# CuteAO3

A browser extension (Chrome MV3) that restyles and gently improves
**Archive of Our Own** — <https://archiveofourown.org>.

Status: **scaffolding only.** The architecture, routing and settings plumbing
are in place. No UI has been built yet — every `pages/*/script.js` is an empty
`init()`, and every `pages/*/style.css` is an empty file with a header comment.

---

## 1. The one thing to understand first

The instinct is to copy [OldTwitter](https://github.com/dimdenGD/OldTwitter),
which replaces Twitter wholesale. **Do not do that here.** The two sites are
architecturally opposite:

| | Twitter / X | AO3 |
|---|---|---|
| Rendering | React SPA, empty HTML shell + JSON | Ruby on Rails, complete server-rendered HTML |
| Data | internal GraphQL API | none public — the HTML *is* the data |
| Its own JS | can be killed; the API still works | **load-bearing** — kudos, comments, expandable meta, chapter nav run on jQuery |
| Navigation | client-side routing | real page loads, every time |
| Markup quality | opaque generated class names | semantic, stable, id-and-class based |
| Hosting | corporation | volunteer nonprofit, donation-funded, capacity-limited |

OldTwitter blocks every `<script>` and does `documentElement.innerHTML = ourHtml`
because it *has* to — there is nothing useful in the page otherwise. Here, the
server already sent us clean, semantic, accessible markup. Destroying it would
break the site and gain nothing.

**CuteAO3 is progressive enhancement:** let AO3 render, then restyle it and add
to it. Concretely, these are hard rules:

- **Never block AO3's scripts.** No script-blocking MutationObserver.
- **Never replace the document.** No `documentElement.innerHTML =`.
- **Never remove AO3's interactive controls.** Restyle them, or wrap them.
  If you want a nicer kudos button, style the existing `a.kudo` or trigger it —
  do not reimplement the form.
- **Prefer CSS to JS.** Most of what this extension wants to do is achievable
  with a stylesheet, and CSS cannot break the page.

---

## 2. Layout

```
manifest.json          MV3 manifest. Content scripts run at document_start.
scripts/
  config.js            Namespace, route table (PAGES), settings DEFAULTS.
  storage.js           sync + local-mirror settings. Exposes CuteAO3.vars.
  helpers.js           DOM/asset utilities. Side-effect free.
  router.js            pathname -> page descriptor.
  ao3.js               AO3 data layer: selectors, CSRF, throttled requests.
  injection.js         Entry point. Boots settings, routes, loads page assets.
  background.js        Service worker. Deliberately thin.
styles/
  tokens.css           Every colour/space/type value. Single source of truth.
  base.css             Global-only CSS: kill switch, boot state, motion.
pages/<name>/
  script.js            ES module exporting init({ page, vars, NS }).
  style.css            Scoped under :root[data-cuteao3-page="<name>"].
options/               Extension settings page (a normal extension page).
components/            Reusable UI widgets. Empty; see section 6 before adding.
_locales/<lang>/       Chrome i18n. `en` is the fallback and must be complete.
libraries/             Vendored third-party code. Empty. Record every addition
                       in LIBRARIES.md with source URL, version and licence.
images/ fonts/         Static assets.
docs/                  Notes, AO3 markup snapshots, research.
```

[`docs/structure.md`](docs/structure.md) is the full reference for what belongs
in each folder and what does not — read it before creating a new file.

### Boot sequence

1. `document_start`: the manifest's `content_scripts` load `config` → `storage`
   → `helpers` → `router` → `ao3` → `injection`, plus `tokens.css` and
   `base.css`. These are classic scripts sharing one global scope — hence the
   single `CuteAO3` namespace, and hence **order in the manifest matters**.
2. `injection.js` adds `.cuteao3` and `data-cuteao3-booting` to `<html>`, loads
   settings, and mirrors the critical ones onto `<html>` as data attributes.
   If `enabled` is false it stops here and AO3 is left untouched.
3. It resolves the route and sets `data-cuteao3-page`, then injects
   `pages/shared/style.css` and `pages/<name>/style.css`.
4. At `DOMContentLoaded` it dynamically `import()`s `pages/shared/script.js`
   then `pages/<name>/script.js` and awaits each `init()`. A module that throws
   is logged and skipped — one broken page never takes down the rest.

`import()` of a `web_accessible_resource` works from a content script and keeps
everything in the **isolated world**, where `chrome.*` is available. That is why
we do this instead of OldTwitter's `chrome.scripting.executeScript` dance (which
injects into the MAIN world and loses `chrome.*`). Only reach for the
background-injection route if you specifically need to touch AO3's page-world
JS — and think hard first, because you probably don't.

### Adding a route

1. Add an entry to `CuteAO3.PAGES` in `scripts/config.js`. **Order matters** —
   the first match wins, so specific patterns go above greedy ones. Note how
   `user` sits below all the other `/users/...` routes for this reason.
2. `mkdir pages/<name>/` with `script.js` (export `init`) and `style.css`.
3. Reload the extension. No other wiring.

### Adding a setting

1. Add the key and default to `CuteAO3.DEFAULTS` in `scripts/config.js`.
2. If CSS needs to react to it before first paint, add it to `CRITICAL_KEYS`
   too — it then appears as `<html data-cuteao3-<key>="...">`.
3. Drop a control with `data-setting="<key>"` into `options/index.html`.
   `options/script.js` binds it generically; no per-setting code.

---

## 3. AO3 domain knowledge

### Routes worth knowing

```
/                                  home / dashboard
/works/:id                         full work (all chapters on one page)
/works/:id/chapters/:chapter_id    single chapter
/chapters/:id                      redirects into the above
/works/:id/navigate                chapter index
/works                             browse/filter listing
/works/search                      advanced search form
/tags/:tag                         tag landing page
/tags/:tag/works                   works under a tag  (the tag segment is
                                   escaped: "/" becomes "*s*", "&" becomes
                                   "*a*", and so on)
/users/:username                   dashboard
/users/:username/profile           profile
/users/:username/pseuds/:pseud     pseud-scoped view
/users/:username/works             a user's works
/users/:username/bookmarks         a user's bookmarks
/users/:username/inbox             comment inbox
/series/:id                        series
/collections/:name                 collection
```

`scripts/config.js` is the authoritative list of what we currently handle.
Anything unmatched still gets `tokens.css`, `base.css` and `pages/shared`.

### DOM landmarks

`AO3.SELECTORS` in `scripts/ao3.js` is the map. **Keep every selector there**,
never inline in a page script — AO3's markup is stable but not contractual, and
a redesign should be a one-file fix.

The ones that matter most: `#header`, `#main`, `#footer`, `#greeting` (only
present when logged in), `li.blurb` (one entry in any listing), `dl.stats`,
`dl.work.meta.group` (the work's metadata block), `#workskin` and `.userstuff`
(the work body), `#feedback` (kudos/comments), `ol.pagination`, `.flash`.

> The selectors in `ao3.js` are a **starting map written from memory. Verify
> each one against live AO3 before depending on it**, and correct the file when
> you find a mismatch.

### Sacred ground: the work body

`#workskin` carries the author's own CSS (AO3's "work skins" feature) and
`.userstuff` is their formatting. Restyling either changes how someone's fanwork
reads, which is not ours to do. **Style the page around the work, not the
work.** Font size and line height of the reading view are a legitimate setting;
overriding an author's deliberate layout is not.

### Being a good citizen

AO3 is run by a volunteer nonprofit on donated hardware and is regularly at
capacity. Every request we make is a real cost to them.

- Route **all** network calls through `AO3.request()`. It serialises requests,
  enforces a floor delay, and backs off for a minute on 429/503.
- Never fetch what the current page already contains.
- Never prefetch speculatively, never crawl, never poll.
- Treat 429 as *stop*, not *retry harder*.
- Read AO3's Terms of Service before building anything that fetches in bulk.
  Do not build mass-download or republishing features — works belong to their
  authors and belong on AO3.

### Existing ecosystem

AO3 has a first-party **Site Skins** feature (account → Skins) that lets users
apply their own CSS site-wide, and there are established extensions in this
space. Two consequences:

- A user may already have a Site Skin applied, and our CSS will interact with
  it. Scope under `.cuteao3` and avoid `!important` so their choices can win.
- Before building a feature, check whether a Site Skin could do it. If pure CSS
  suffices, that is a better answer than an extension feature.

### Accessibility

AO3 has an unusually high proportion of screen-reader and keyboard users, and
its markup is deliberately accessible (skip links, landmarks, real headings,
`<label>`s). Do not regress that:

- Never remove a heading, landmark, label or skip link to make something look
  tidier. Restyle it instead.
- Keep focus visible and tab order intact.
- Anything interactive we add must be a `<button>` or `<a>`, keyboard-reachable
  and labelled — not a `<div>` with a click handler.
- `prefers-reduced-motion` is already honoured in `base.css`. Keep it that way.

---

## 4. Conventions

- **No build step.** Files ship as written. No bundler, no transpiler, no
  framework. Keep it that way unless there is a compelling reason.
- **No `innerHTML` with AO3 data.** Work titles, tags, summaries, usernames and
  comments are all user-authored. Use `textContent` or `CuteAO3.el()`.
- **Namespace everything.** AO3 ships jQuery as `$`/`jQuery`. Never touch a bare
  global; hang everything off `CuteAO3`.
- **Prefix our classes and data attributes** with `cuteao3-` / `data-cuteao3-`
  so a stray selector can never match AO3's own markup, and so everything we
  added is greppable and removable.
- **Tokens only in CSS.** No raw hex, px size or font family outside
  `styles/tokens.css`.
- **Scope, don't `!important`.** `:root[data-cuteao3-page="work"] .foo` beats
  AO3's flat selectors on specificity. Reserve `!important` for AO3's inline
  styles, and leave a comment saying why.
- **The kill switch must be total.** With `enabled: false`, AO3 must look and
  behave exactly as it does without the extension installed.
- 4-space indent, double quotes in JS, trailing semicolons — matching what is
  already in `scripts/`.

---

## 5. Testing

There is no test harness. Load unpacked and check manually:

```
chrome://extensions → Developer mode → Load unpacked → this folder
```

After any change, walk this list — these are where things break:

- Logged out **and** logged in (`#greeting` only exists when logged in).
- A work with one chapter and a work with many.
- A work with an author-supplied work skin (`#workskin` with real CSS).
- A long listing page, and an empty one ("no results").
- A page we don't specialise (posting form, FAQ, tag wrangling) — should be
  untouched but not broken.
- The extension toggled off — AO3 must be pristine.
- Dark and light, and `theme: auto` with the OS setting flipped.
- Narrow viewport. AO3 is responsive; don't break it.
- With a third-party AO3 Site Skin applied.
- Check the console for `[CuteAO3]` warnings.

---

## 6. Roadmap / open decisions

Nothing below is decided. These are the questions the first real feature work
has to answer.

- **Visual direction.** `styles/tokens.css` currently holds placeholder pinks.
  Pick a real palette and replace them there — that file is designed so this is
  a one-file change.
- **Icons.** `manifest.json` intentionally declares no `icons` or
  `default_icon`, because Chrome refuses to load an extension that points at
  missing files. Add PNGs at 16/32/48/128 to `images/` and add the keys back.
- **Scope of the first release.** Suggested order, cheapest and safest first:
  reading view typography → listing blurbs → header/nav → dark mode polish.
- **`components/`.** Empty on purpose. Only create shared widgets once two pages
  actually need the same one; don't build an abstraction layer up front.
- **Firefox.** MV3 differs (`browser.*`, background scripts, `import()` of
  web-accessible resources). Not attempted. If it matters, decide early.
- **Localisation.** `en` and `es` exist with the strings needed so far.

---

## 7. Reference

- OldTwitter, the inspiration (but see section 1 for why we diverge):
  <https://github.com/dimdenGD/OldTwitter>
- AO3's source is open (Rails, AGPL): <https://github.com/otwcode/otwarchive> —
  the fastest way to confirm a route or a template's real markup.
- Chrome MV3 content scripts:
  <https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts>
