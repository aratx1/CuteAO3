/**
 * CuteAO3 — options page.
 *
 * Generic wiring: any element carrying data-setting="<key>" is bound to that
 * key in CuteAO3.DEFAULTS, in both directions. Adding a setting means adding
 * it to DEFAULTS and dropping a control into index.html — no code here.
 */
(async () => {
    const NS = globalThis.CuteAO3;

    // Fill in localised text.
    for (const node of document.querySelectorAll("[data-i18n]")) {
        const message = chrome.i18n.getMessage(node.dataset.i18n);
        if (message) node.textContent = message;
    }

    const vars = await NS.loadSettings();

    for (const input of document.querySelectorAll("[data-setting]")) {
        const key = input.dataset.setting;
        if (!(key in NS.DEFAULTS)) {
            console.warn(`[CuteAO3] unknown setting "${key}"`);
            continue;
        }

        // Read current value into the control.
        if (input.type === "checkbox") input.checked = Boolean(vars[key]);
        else input.value = vars[key];

        // Write changes straight back — no explicit save button.
        input.addEventListener("change", () => {
            const value =
                input.type === "checkbox"
                    ? input.checked
                    : input.type === "number" || input.type === "range"
                      ? Number(input.value)
                      : input.value;
            NS.setSettings({ [key]: value });
        });
    }
})();
