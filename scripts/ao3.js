/**
 * CuteAO3 — the AO3 data layer.
 *
 * IMPORTANT ARCHITECTURAL NOTE
 * AO3 has no public JSON API. Everything below either reads the HTML the
 * server already rendered into this page, or fetches another AO3 page and
 * parses it with DOMParser. There is no equivalent of Twitter's GraphQL layer
 * and there is no shortcut around this.
 *
 * AO3 runs on donations and is chronically capacity-constrained. Every extra
 * request we make is a real cost to a volunteer-run nonprofit. Rules:
 *   - Never fetch anything the current page already contains.
 *   - Never prefetch speculatively or crawl in the background.
 *   - Route every network call through `request()` so the throttle applies.
 *   - Cache aggressively; treat a 429 as "stop", not "retry harder".
 */
(() => {
    const NS = globalThis.CuteAO3;
    const AO3 = (NS.AO3 = {});

    /**
     * AO3's markup is stable but not contractual. Keep every selector here
     * rather than scattered through page scripts, so a redesign is a one-file
     * fix. VERIFY each of these against live AO3 before depending on it —
     * they are a starting map, not a guarantee.
     */
    AO3.SELECTORS = {
        // Page chrome
        header: "#header",
        main: "#main",
        footer: "#footer",
        greeting: "#greeting",
        flash: ".flash",
        pagination: "ol.pagination",

        // Listings
        blurb: "li.blurb",
        blurbTitle: ".header .heading a",
        blurbTags: "ul.tags",
        blurbSummary: ".userstuff.summary",
        blurbStats: "dl.stats",

        // Work / chapter reading view
        workMeta: "dl.work.meta.group",
        workSkin: "#workskin",
        chapters: "#chapters",
        chapterText: ".userstuff",
        feedback: "#feedback",
        kudoLink: "a.kudo",
        comments: "#comments_placeholder",
    };

    /** Rails CSRF token. Required for any state-changing POST. */
    AO3.csrfToken = () =>
        document.querySelector('meta[name="csrf-token"]')?.content || null;

    /** Logged-in username, or null when browsing logged out. */
    AO3.currentUser = function currentUser() {
        const link = document.querySelector('#greeting a[href^="/users/"]');
        if (!link) return null;
        const match = link.getAttribute("href").match(/^\/users\/([^/]+)/);
        return match ? decodeURIComponent(match[1]) : null;
    };

    // --- Throttled request queue -------------------------------------------
    // Serialised with a floor delay between calls. Deliberately conservative.

    const MIN_DELAY_MS = 1000;
    let chain = Promise.resolve();
    let lastCall = 0;
    let backoffUntil = 0;

    /**
     * The ONLY way this extension should touch the network for AO3 URLs.
     * Same-origin and credentialed, so the user's session applies.
     */
    AO3.request = function request(path, options = {}) {
        chain = chain.then(async () => {
            if (Date.now() < backoffUntil) {
                throw new Error("CuteAO3: backing off after a rate limit");
            }
            const wait = MIN_DELAY_MS - (Date.now() - lastCall);
            if (wait > 0) await new Promise((r) => setTimeout(r, wait));
            lastCall = Date.now();

            const response = await fetch(path, {
                credentials: "same-origin",
                ...options,
            });

            if (response.status === 429 || response.status === 503) {
                // AO3 is over capacity or we are being throttled. Stand down
                // for a while rather than adding to the load.
                backoffUntil = Date.now() + 60_000;
                throw new Error(`CuteAO3: AO3 returned ${response.status}`);
            }
            return response;
        });
        return chain;
    };

    /** Fetch an AO3 page and hand back a parsed Document. */
    AO3.fetchDocument = async function fetchDocument(path) {
        const response = await AO3.request(path, {
            headers: { Accept: "text/html" },
        });
        const html = await response.text();
        return new DOMParser().parseFromString(html, "text/html");
    };

    // --- Parsers -----------------------------------------------------------
    // TODO: implement as features need them. Each should take a DOM node and
    // return a plain object; none should touch the network or the page.
    //
    //   AO3.parseBlurb(li)      -> { id, title, authors, fandoms, tags, stats }
    //   AO3.parseWorkMeta(dl)   -> { rating, warnings, category, stats, ... }
    //   AO3.parseUser(doc)      -> { name, pseuds, joined, bio }
    //
    // Treat every extracted string as untrusted text. Insert with textContent
    // or NS.el(), never innerHTML — AO3 content is user-authored.

    // --- Actions -----------------------------------------------------------
    // TODO: authenticated POSTs (kudos, bookmark, subscribe). All of these
    // need AO3.csrfToken() and must go through AO3.request(). Prefer clicking
    // AO3's own controls over reimplementing its forms where possible.
})();
