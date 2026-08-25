/**
 * CuteAO3 — global configuration.
 *
 * Content scripts declared in the manifest share ONE global scope (they are
 * classic scripts, not modules). Everything hangs off the `CuteAO3` namespace
 * so we never collide with AO3's own globals (it ships jQuery as `$`/`jQuery`).
 */
const CuteAO3 = (globalThis.CuteAO3 = globalThis.CuteAO3 || {});

CuteAO3.VERSION = chrome.runtime.getManifest().version;

/**
 * Route table. `injection.js` walks this in order and stops at the first match,
 * so ORDER MATTERS: put specific paths above greedy ones.
 *
 *   name    - folder under pages/<name>/ holding style.css + script.js
 *   paths   - array of exact strings and/or RegExp tested against location.pathname
 *   exclude - exact pathnames that must NOT match (escape hatch for greedy regex)
 *
 * AO3 route reference lives in CLAUDE.md.
 */
CuteAO3.PAGES = [
    {
        name: "home",
        paths: ["/"],
    },
    {
        // A single chapter or a full work. Both render the same reading view.
        name: "work",
        paths: [
            /^\/works\/\d+$/,
            /^\/works\/\d+\/chapters\/\d+$/,
            /^\/chapters\/\d+$/,
            /^\/works\/\d+\/navigate$/,
        ],
    },
    {
        // Any page that is a list of work/bookmark blurbs.
        name: "worklist",
        paths: [
            "/works",
            /^\/tags\/[^/]+\/works$/,
            /^\/users\/[^/]+\/works$/,
            /^\/users\/[^/]+\/pseuds\/[^/]+\/works$/,
            /^\/collections\/[^/]+\/works$/,
        ],
    },
    {
        name: "bookmarks",
        paths: [
            "/bookmarks",
            /^\/users\/[^/]+\/bookmarks$/,
            /^\/users\/[^/]+\/pseuds\/[^/]+\/bookmarks$/,
            /^\/tags\/[^/]+\/bookmarks$/,
        ],
    },
    {
        name: "series",
        paths: [/^\/series\/\d+$/, /^\/users\/[^/]+\/series$/],
    },
    {
        name: "tag",
        paths: [/^\/tags\/[^/]+$/, "/tags"],
    },
    {
        name: "collection",
        paths: [/^\/collections\/[^/]+$/, "/collections"],
    },
    {
        name: "search",
        paths: [
            "/works/search",
            "/bookmarks/search",
            "/people/search",
            "/tags/search",
            "/search",
        ],
    },
    {
        name: "inbox",
        paths: [/^\/users\/[^/]+\/inbox$/],
    },
    {
        // Profile / dashboard. Greedy — keep last among /users/ routes.
        name: "user",
        paths: [
            /^\/users\/[^/]+$/,
            /^\/users\/[^/]+\/profile$/,
            /^\/users\/[^/]+\/pseuds\/[^/]+$/,
            /^\/users\/[^/]+\/(readings|subscriptions|collections|gifts)$/,
        ],
    },
];

/**
 * User settings and their defaults. Anything added here is automatically
 * persisted, exposed on `CuteAO3.vars`, and mirrored onto <html> as a
 * `data-cuteao3-<key>` attribute so plain CSS can react to it.
 *
 * Keep keys flat and serialisable — chrome.storage.sync has a 8KB per-item cap.
 */
CuteAO3.DEFAULTS = {
    enabled: true,
    theme: "auto", // "auto" | "light" | "dark"
    accent: "pink",
    fontScale: 100,
    language: "auto",
};

/**
 * Settings that must be applied before first paint to avoid a flash of
 * unstyled AO3. `injection.js` reads these from a synchronous local mirror.
 */
CuteAO3.CRITICAL_KEYS = ["enabled", "theme", "accent"];
