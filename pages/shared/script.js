/**
 * CuteAO3 — shared module.
 *
 * Runs on EVERY AO3 page, before the route-specific module. This is the place
 * for site chrome that exists regardless of route: header, nav, footer, flash
 * messages, pagination, and anything that should be consistent site-wide.
 *
 * Because it runs everywhere, it must be cheap and must never assume a
 * particular page's markup is present. Guard every lookup.
 *
 * @param {object} ctx
 * @param {object|null} ctx.page - the matched descriptor, or null for
 *                                 unspecialised routes (posting forms, FAQ,
 *                                 admin pages, ...). Handle null.
 * @param {object}      ctx.vars - current user settings
 * @param {object}      ctx.NS   - the CuteAO3 namespace
 */
export function init({ page, vars, NS }) {
    // Nothing yet — scaffolding only.
}
