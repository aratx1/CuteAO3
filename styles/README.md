# styles/

Global CSS, loaded via `content_scripts.css` in the manifest so it applies
before first paint.

- `tokens.css` — every colour, space and type value. Single source of truth.
- `base.css` — global behaviour only (kill switch, boot state, motion).

Page-specific CSS lives in `pages/<name>/style.css` and is injected at runtime
by `scripts/injection.js`.

See [docs/structure.md](../docs/structure.md) for what belongs in every folder.
