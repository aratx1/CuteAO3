# Folder structure

What belongs in each folder, and — just as importantly — what does not. When
you are about to create a file and are unsure where it goes, this is the
reference. If a new file does not clearly belong anywhere below, that is a
signal the structure needs a decision, not that you should improvise.

Architectural background lives in [CLAUDE.md](../CLAUDE.md); this document is
purely about placement.

---

## Root

| File | Purpose |
|------|---------|
| `manifest.json` | MV3 manifest. The only place that declares content scripts, permissions and web-accessible resources. |
| `CLAUDE.md` | Architecture, AO3 domain knowledge, conventions, roadmap. Read first. |
| `README.md` | What the extension is and how to install it, for a human arriving cold. |
| `LIBRARIES.md` | Attribution table for everything in `libraries/`. |
| `package.json` | Metadata only. There is no build step and no runtime dependency. |
| `.gitignore` | |

**Keep the root small.** New top-level files need a reason. Loose scripts,
notes and experiments belong in `docs/` or `scratch/` (git-ignored).

---

## `scripts/`

Core extension logic. Everything here is a **classic script** loaded by the
manifest into one shared global scope, so all of it hangs off the `CuteAO3`
namespace, and **the order in `manifest.json` matters**.

**Belongs here:** anything that runs on every AO3 page regardless of route, or
that is infrastructure for the page modules.

| File | Owns |
|------|------|
| `config.js` | The `CuteAO3` namespace, the `PAGES` route table, `DEFAULTS`, `CRITICAL_KEYS`. |
| `storage.js` | Settings load/save/subscribe. Owns `CuteAO3.vars`. |
| `helpers.js` | Generic DOM and asset utilities. **Must stay side-effect free.** |
| `router.js` | Turning `location.pathname` into a page descriptor. Nothing else. |
| `ao3.js` | Everything AO3-specific: the selector map, CSRF token, the throttled request queue, parsers. |
| `injection.js` | Boot sequence and orchestration. The entry point. |
| `background.js` | Service worker. Deliberately thin and stateless. |

**Does not belong here:** per-route logic (→ `pages/`), reusable widgets
(→ `components/`), third-party code (→ `libraries/`), options-page code
(→ `options/`).

Rules:

- A new file here must be added to `manifest.json` in the right position, and
  documented in the table above and in CLAUDE.md's layout section.
- No file here may assume a particular page's markup exists.
- Every AO3 selector goes in `ao3.js`, never inline elsewhere.
- Every AO3 network call goes through `AO3.request()`.

---

## `styles/`

Global CSS, loaded via `content_scripts.css` so it applies before first paint.

| File | Owns |
|------|------|
| `tokens.css` | Every colour, spacing value, radius, shadow, font and duration. Plus the light and dark palettes. |
| `base.css` | Global behaviour only: the `cuteao3-off` kill switch, the booting state, `prefers-reduced-motion`. |

**Belongs here:** rules that are true on every AO3 page without exception.

**Does not belong here:** anything that targets a specific AO3 component or
route. Site chrome (header, nav, footer, pagination) goes in
`pages/shared/style.css`; everything else in `pages/<route>/style.css`.

Rules:

- **No raw values outside `tokens.css`.** No hex, no px font sizes, no font
  families anywhere else in the project — including `pages/` and `options/`.
- Scope under `.cuteao3` (set on `<html>`) so we win specificity without
  `!important` and so a user's own AO3 Site Skin can still coexist.
- If you add a token, add it to both the light palette and both dark blocks.

---

## `pages/`

One folder per route, named exactly after a `name` in `CuteAO3.PAGES`.

```
pages/<name>/
  script.js    ES module exporting init({ page, vars, NS })
  style.css    scoped under :root[data-cuteao3-page="<name>"]
```

Both files are required, even when empty — `injection.js` loads both
unconditionally and a missing one logs a warning on every page view.

`pages/shared/` is the exception: it runs on **every** AO3 page, before the
route module, and owns site chrome (header, nav, footer, flash messages,
pagination). Because it runs everywhere it must be cheap and must guard every
lookup — `page` may be `null` on routes we do not specialise.

**Belongs in a page module:** logic specific to that route, and only that
route.

**Does not belong:** anything two routes both need (→ `components/` once the
second one actually appears — not before), AO3 selectors (→ `scripts/ao3.js`),
raw CSS values (→ `styles/tokens.css`).

Rules:

- `init()` may be async; `injection.js` awaits it. Throwing is contained.
- The module runs in the isolated world. `chrome.*` is available; AO3's jQuery
  is not.
- Never insert AO3 text with `innerHTML`. Use `textContent` or `CuteAO3.el()`.
- Prefix any class or data attribute you add with `cuteao3-` / `data-cuteao3-`.

---

## `components/`

Reusable UI widgets shared by two or more page modules. **Currently empty, on
purpose.**

Create one only when a second page genuinely needs the same widget — not in
anticipation. A component extracted from a single caller is an abstraction
guessing at its own requirements.

When the time comes, mirror the `pages/` shape: `components/<name>/script.js`
exporting the widget, plus `components/<name>/style.css` if it needs styling,
imported by whoever uses it.

---

## `options/`

The extension's settings page. A normal extension page, not an injection, so
there is no AO3 CSS to fight and no isolated-world caveat.

| File | Owns |
|------|------|
| `index.html` | Markup. Controls carry `data-setting="<key>"` and text nodes carry `data-i18n="<key>"`. |
| `script.js` | Generic binding of `data-setting` controls to `CuteAO3.DEFAULTS`, in both directions. |
| `style.css` | Styling for this page. Consumes `styles/tokens.css` so settings and on-site UI match. |

Rules:

- It reuses `scripts/config.js` and `scripts/storage.js` by `<script src>`, so
  the options page and the content scripts can never disagree about a key name
  or a default.
- Adding a setting should require **no code here** — a key in `DEFAULTS` and a
  control with `data-setting`. If you find yourself writing per-setting logic in
  `script.js`, reconsider the setting's shape first.

---

## `_locales/`

Chrome i18n. One folder per language code, each containing `messages.json`.

- `en` is the `default_locale` and the fallback for every missing key, so **it
  must always contain every key**. Other languages may be partial.
- Manifest strings use `"__MSG_key__"`; JS uses `chrome.i18n.getMessage("key")`.
- HTML has no native support — mark nodes with `data-i18n="key"` and let the
  page script fill in `textContent`.

**Does not belong here:** anything not user-facing text. No config, no data.

---

## `libraries/`

Vendored third-party code, copied in as files. **Currently empty.**

Every addition needs a row in [`LIBRARIES.md`](../LIBRARIES.md) — file name,
library, version, source URL, licence — **in the same commit**. With no package
manager for runtime code, that table is the only record that exists.

Before adding anything, ask whether it is needed. This extension is plain CSS
and DOM manipulation; most candidates are not.

---

## `images/` and `fonts/`

Static assets, exposed to AO3 pages via `web_accessible_resources` and loaded
with `CuteAO3.url(path)` / `chrome.runtime.getURL(path)`.

- `images/` — extension icons (16/32/48/128, still to be made), UI graphics,
  decorative assets.
- `fonts/` — self-hosted font files. Only bundle a font we have the licence to
  redistribute, and note it in `LIBRARIES.md` alongside code.

Both currently hold only a `.gitkeep`. Prefer SVG for UI graphics, keep raster
assets small — everything here ships in the extension package.

---

## `docs/`

Working notes too long for a code comment and too specific for CLAUDE.md:
markup snapshots (personal data stripped), selector audit records, design
notes, screenshots, rationale.

`structure.md` (this file) and `README.md` are the exceptions — they are
reference, not notes.

If a note hardens into a rule that future work must follow, **promote it into
CLAUDE.md** rather than leaving it buried here. `docs/` is where things are
figured out; CLAUDE.md is where things are decided.
