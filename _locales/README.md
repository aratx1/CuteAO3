# _locales/

Standard Chrome i18n. `en` is the `default_locale` and is therefore the
fallback for every missing key — it must always contain every key.

Usage:

- In `manifest.json`: `"__MSG_key__"`
- In JS: `chrome.i18n.getMessage("key")`
- In HTML: no native support. Mark nodes with `data-i18n="key"` and let the
  page script fill in `textContent` (see `options/script.js`).

Adding a language: create `_locales/<code>/messages.json`. Partial files are
fine — anything absent falls back to `en`.

See [docs/structure.md](../docs/structure.md) for what belongs in every folder.
