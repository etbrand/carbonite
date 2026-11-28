// Client-side navigation, the way dcc.Link does it: change the URL without
// reloading the page, then tell Dash. dcc.Location (and so Dash Pages'
// page_container) listens for `_dashprivate_pushstate` and back/forward
// (`popstate`).
import React from "react";

const { useEffect, useState } = React;

const PUSHSTATE = "_dashprivate_pushstate";

// Whether a click on a link should be left to the browser: another tab or
// window, a download, or a modified click
export function isBrowserClick(event, target) {
    return (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        Boolean(target && target !== "_self")
    );
}

// The link's URL, resolved against the page; null if it leaves the app's
// origin (such links load normally)
export function internalUrl(href) {
    if (!href) {
        return null;
    }

    const url = new URL(href, window.location.href);
    return url.origin === window.location.origin ? url : null;
}

export function navigate(url) {
    if (url.href !== window.location.href) {
        window.history.pushState({}, "", url.href);
        window.dispatchEvent(new CustomEvent(PUSHSTATE));
    }
    window.scrollTo(0, 0);
}

// Whether a link points at the current page. A link with a hash (#section)
// also needs the hash to match; a trailing slash doesn't matter.
export function isCurrent(href, location = window.location) {
    const url = internalUrl(href);

    if (!url) {
        return false;
    }

    const path = pathname => pathname.replace(/\/+$/, "") || "/";
    const samePath = path(url.pathname) === path(location.pathname);

    return url.hash ? samePath && url.hash === location.hash : samePath;
}

// The current URL, re-read after every navigation
export function useLocation() {
    const [href, setHref] = useState(() => window.location.href);

    useEffect(() => {
        const update = () => setHref(window.location.href);

        window.addEventListener(PUSHSTATE, update);
        window.addEventListener("popstate", update);
        window.addEventListener("hashchange", update);
        return () => {
            window.removeEventListener(PUSHSTATE, update);
            window.removeEventListener("popstate", update);
            window.removeEventListener("hashchange", update);
        };
    }, []);

    return href;
}
