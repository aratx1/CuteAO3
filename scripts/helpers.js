/**
 * CuteAO3 — shared utilities.
 *
 * Everything here must be side-effect free: this file is loaded on every AO3
 * page, including ones we do not specialise.
 */
(() => {
    const NS = globalThis.CuteAO3;

    /** Resolve an extension-relative path to a loadable URL. */
    NS.url = (path) => chrome.runtime.getURL(path);

    /** Fetch a text asset shipped inside the extension. */
    NS.asset = (path) => fetch(NS.url(path)).then((r) => r.text());

    /**
     * Wait for a selector to exist. AO3 renders server-side, so most nodes are
     * already there at DOMContentLoaded — this is for the few bits its jQuery
     * adds later (comment forms, kudos response, expandable sections).
     */
    NS.waitFor = function waitFor(selector, { root = document, timeout = 5000 } = {}) {
        const existing = root.querySelector(selector);
        if (existing) return Promise.resolve(existing);

        return new Promise((resolve) => {
            const observer = new MutationObserver(() => {
                const el = root.querySelector(selector);
                if (!el) return;
                observer.disconnect();
                clearTimeout(timer);
                resolve(el);
            });
            const timer = setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeout);
            observer.observe(root === document ? document.documentElement : root, {
                childList: true,
                subtree: true,
            });
        });
    };

    /** Run `fn` once the DOM is parsed, or immediately if it already is. */
    NS.ready = function ready(fn) {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", fn, { once: true });
        } else {
            fn();
        }
    };

    /**
     * Inject a <style> or <link> into <head>. Tagged with a data attribute so
     * a later toggle can find and remove it without touching AO3's own styles.
     */
    NS.addStylesheet = function addStylesheet(href, id) {
        if (id && document.querySelector(`link[data-cuteao3="${id}"]`)) return;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = NS.url(href);
        if (id) link.dataset.cuteao3 = id;
        (document.head || document.documentElement).appendChild(link);
        return link;
    };

    /**
     * Build an element from a tag, props and children. Prefer this over
     * innerHTML anywhere AO3 data is involved — work titles, tags, summaries
     * and usernames are all user-authored and must never be parsed as HTML.
     */
    NS.el = function el(tag, props = {}, ...children) {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props)) {
            if (key === "class") node.className = value;
            else if (key === "dataset") Object.assign(node.dataset, value);
            else if (key.startsWith("on") && typeof value === "function") {
                node.addEventListener(key.slice(2).toLowerCase(), value);
            } else if (value != null) node.setAttribute(key, value);
        }
        for (const child of children.flat()) {
            if (child == null) continue;
            node.append(child);
        }
        return node;
    };

    NS.debounce = function debounce(fn, ms = 150) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), ms);
        };
    };

    NS.log = (...args) => console.log("%c[CuteAO3]", "color:#d46a92", ...args);
    NS.warn = (...args) => console.warn("[CuteAO3]", ...args);
})();
