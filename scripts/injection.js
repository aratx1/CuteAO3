/**
 * CuteAO3 — entry point.
 *
 * Runs at document_start on every AO3 page. Responsibilities, in order:
 *   1. Stamp critical settings onto <html> before first paint (no flash).
 *   2. Resolve the URL to a page descriptor.
 *   3. Load that page's stylesheet and module.
 *
 * We deliberately do NOT block AO3's own scripts or replace the document.
 * AO3 renders server-side and its jQuery drives kudos, comments and the
 * expandable meta sections — destroying it would break the site. This is
 * progressive enhancement over markup that is already correct.
 */
(async () => {
    const NS = globalThis.CuteAO3;
    const root = document.documentElement;

    // --- 1. Critical path --------------------------------------------------
    // Synchronous-ish: mark the document as ours immediately so base.css can
    // take effect on the very first paint, then correct it once settings load.

    root.classList.add("cuteao3");
    root.dataset.cuteao3Booting = "true";

    let settings;
    try {
        settings = await NS.loadSettings();
    } catch (e) {
        NS.warn("could not load settings, falling back to defaults", e);
        settings = { ...NS.DEFAULTS };
    }

    /** Mirror settings onto <html> so CSS can key off them with no JS. */
    function applySettings(vars) {
        for (const key of NS.CRITICAL_KEYS) {
            root.dataset[`cuteao3${key[0].toUpperCase()}${key.slice(1)}`] =
                String(vars[key]);
        }
        root.classList.toggle("cuteao3-off", !vars.enabled);
    }

    applySettings(settings);
    NS.onSettingsChanged((_patch, vars) => applySettings(vars));

    if (!settings.enabled) {
        delete root.dataset.cuteao3Booting;
        return;
    }

    // --- 2. Route ----------------------------------------------------------

    const page = NS.resolvePage();
    NS.page = page;
    root.dataset.cuteao3Page = page ? page.name : "other";

    // --- 3. Load page assets ----------------------------------------------
    // Shared chrome (header, footer, nav) runs on every AO3 page. The page
    // module runs only on routes we specialise; unmatched routes still get
    // tokens.css, base.css and pages/shared.

    const modules = ["shared"];
    if (page) modules.push(page.name);

    for (const name of modules) {
        NS.addStylesheet(`pages/${name}/style.css`, `page-${name}`);
    }

    NS.ready(async () => {
        for (const name of modules) {
            try {
                const mod = await import(NS.url(`pages/${name}/script.js`));
                await mod.init?.({ page, vars: NS.vars, NS });
            } catch (e) {
                // One broken page must never take down the rest of the page.
                NS.warn(`page module "${name}" failed`, e);
            }
        }
        delete root.dataset.cuteao3Booting;
        NS.log(`v${NS.VERSION} ready — page: ${page ? page.name : "other"}`);
    });
})();
