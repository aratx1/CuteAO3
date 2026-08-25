# Third-party libraries

Everything vendored into `libraries/` must be listed here.

CuteAO3 has **no build step and no package manager for runtime code** — any
dependency is a file copied into `libraries/` and loaded directly. That makes it
easy to accidentally ship unattributed or unlicensed code, so the rule is:

> No file lands in `libraries/` without a row in this table, in the same commit.

| File | Library | Version | Source | Licence |
|------|---------|---------|--------|---------|
| _(none yet)_ | | | | |

Before adding anything, ask whether it is needed at all. The extension is
plain CSS and DOM manipulation; most candidates are not.
