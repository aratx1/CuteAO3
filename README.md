# CuteAO3

A browser extension that restyles **Archive of Our Own** — softer, tidier, with
a proper dark mode.

> **Status: scaffolding.** The architecture and plumbing are in place; no UI has
> been built yet. Installing it right now changes nothing visible.

## Install (development)

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. **Load unpacked** → select this folder

There is no build step. Edit a file, hit reload on the extensions page, refresh
AO3.

## How it works

AO3 is a server-rendered Rails app, not a single-page app. CuteAO3 therefore
does **progressive enhancement**: it lets AO3 render its own HTML, then applies
its stylesheet and per-page tweaks on top. It never blocks AO3's scripts and
never replaces the document — doing so would break kudos, comments and chapter
navigation.

- `scripts/` — namespace, settings, router, AO3 data layer, entry point
- `styles/` — design tokens and global CSS
- `pages/<route>/` — per-route `style.css` + `script.js`
- `options/` — the settings page

Turning the extension off in settings leaves AO3 completely untouched.

## Contributing / working on this

Read **[CLAUDE.md](CLAUDE.md)** first. It covers the architecture, the AO3
domain knowledge (routes, DOM landmarks, rate-limiting etiquette,
accessibility), the project conventions, and the open decisions.

## Not affiliated with AO3

CuteAO3 is an unofficial, third-party extension. It is not affiliated with,
endorsed by, or supported by the Organization for Transformative Works.
