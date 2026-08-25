/**
 * CuteAO3 — settings storage.
 *
 * Two-tier on purpose:
 *   chrome.storage.sync  — source of truth, follows the user across devices.
 *   chrome.storage.local — mirror, used because sync can be slow/unavailable
 *                          and we need something readable before first paint.
 *
 * `CuteAO3.vars` is the live snapshot every other script reads from.
 */
(() => {
    const NS = globalThis.CuteAO3;

    NS.vars = { ...NS.DEFAULTS };

    const listeners = new Set();

    /** Load settings, filling in defaults for anything missing. */
    NS.loadSettings = async function loadSettings() {
        const [sync, local] = await Promise.all([
            chrome.storage.sync.get(null).catch(() => ({})),
            chrome.storage.local.get("mirror").catch(() => ({})),
        ]);

        const stored = Object.keys(sync).length ? sync : local.mirror || {};
        NS.vars = { ...NS.DEFAULTS, ...stored };

        // Keep the local mirror fresh for the next page load's critical path.
        chrome.storage.local.set({ mirror: NS.vars }).catch(() => {});

        return NS.vars;
    };

    /** Persist a partial update. Returns the new full snapshot. */
    NS.setSettings = async function setSettings(patch) {
        NS.vars = { ...NS.vars, ...patch };
        await Promise.all([
            chrome.storage.sync.set(patch).catch(() => {}),
            chrome.storage.local.set({ mirror: NS.vars }).catch(() => {}),
        ]);
        return NS.vars;
    };

    /** Subscribe to changes made in another tab or in the options page. */
    NS.onSettingsChanged = function onSettingsChanged(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    };

    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "sync") return;
        const patch = {};
        for (const key in changes) patch[key] = changes[key].newValue;
        NS.vars = { ...NS.vars, ...patch };
        chrome.storage.local.set({ mirror: NS.vars }).catch(() => {});
        listeners.forEach((fn) => {
            try {
                fn(patch, NS.vars);
            } catch (e) {
                console.error("[CuteAO3] settings listener failed", e);
            }
        });
    });
})();
