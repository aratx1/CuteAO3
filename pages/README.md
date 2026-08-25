# pages/

One folder per route, matching a `name` in `CuteAO3.PAGES` (`scripts/config.js`).

Each folder holds:

- `script.js` — ES module exporting `init({ page, vars, NS })`
- `style.css` — scoped under `:root[data-cuteao3-page="<name>"]`

`shared/` is special: it runs on every AO3 page, before the route module, and
covers site chrome (header, nav, footer, flash, pagination).

Adding a route:

1. Add an entry to `CuteAO3.PAGES` — order matters, specific before greedy.
2. `mkdir pages/<name>` and copy the `script.js` / `style.css` pattern.
3. Reload the extension. `injection.js` picks it up with no further wiring.

See [docs/structure.md](../docs/structure.md) for what belongs in every folder.
