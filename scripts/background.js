/**
 * CuteAO3 — service worker.
 *
 * Kept intentionally thin. MV3 service workers are killed aggressively, so
 * nothing stateful lives here. Content scripts talk to AO3 directly; this
 * exists for things content scripts cannot do themselves.
 */

chrome.runtime.onInstalled.addListener(({ reason }) => {
    chrome.contextMenus.removeAll(() => {
        chrome.contextMenus.create({
            id: "open_settings",
            title: chrome.i18n.getMessage("action_title"),
            contexts: ["action"],
        });
    });

    if (reason === "install") {
        chrome.runtime.openOptionsPage();
    }
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId === "open_settings") chrome.runtime.openOptionsPage();
});

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    switch (request?.action) {
        case "openOptions":
            chrome.runtime.openOptionsPage();
            return false;

        // Add cross-origin fetches or MAIN-world injection here if a feature
        // ever needs them. Return true to keep sendResponse alive for async.
        default:
            sendResponse({ ok: false, error: "unknown action" });
            return false;
    }
});
