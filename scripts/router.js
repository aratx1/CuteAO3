/**
 * CuteAO3 — routing.
 *
 * AO3 is a classic multi-page app: every navigation is a real document load,
 * so this runs once per page and there is no history/popstate handling to do.
 * If we ever add client-side navigation, this is the single place to teach it.
 */
(() => {
    const NS = globalThis.CuteAO3;

    function matches(pattern, pathname) {
        if (typeof pattern === "string") return pattern === pathname;
        // Reset lastIndex — a /g regex in the table would otherwise be stateful.
        pattern.lastIndex = 0;
        return pattern.test(pathname);
    }

    /**
     * Resolve the current URL to a page descriptor from CuteAO3.PAGES.
     * Returns null when the path is one we do not specialise (those pages still
     * get styles/base.css and pages/shared, just no page-specific script).
     */
    NS.resolvePage = function resolvePage(pathname = location.pathname) {
        // AO3 tolerates trailing slashes; normalise so patterns stay simple.
        if (pathname.length > 1 && pathname.endsWith("/")) {
            pathname = pathname.slice(0, -1);
        }

        for (const page of NS.PAGES) {
            if (page.exclude && page.exclude.includes(pathname)) continue;
            if (page.paths.some((p) => matches(p, pathname))) return page;
        }
        return null;
    };
})();
