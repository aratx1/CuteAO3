/**
 * CuteAO3 — "collection" page module.
 *
 * ES module, loaded by scripts/injection.js after DOMContentLoaded via
 * dynamic import(). Runs in the content script's isolated world, so chrome.*
 * APIs are available and AO3's own globals (jQuery) are NOT.
 *
 * Contract: export an `init` function. It may be async; injection.js awaits it.
 * Throwing here is contained — it will not break other modules or AO3 itself.
 *
 * @param {object} ctx
 * @param {object|null} ctx.page - the matched descriptor from CuteAO3.PAGES
 * @param {object}      ctx.vars - current user settings
 * @param {object}      ctx.NS   - the CuteAO3 namespace (helpers, AO3 layer)
 */
export function init({ page, vars, NS }) {
    // Nothing yet — scaffolding only.
}
