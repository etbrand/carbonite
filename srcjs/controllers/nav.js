// The side nav's behaviour, shared by carbon_page() (R, srcjs/carbon-page.js)
// and Page/NavItem (Dash). Each package routes its own way (R between panels
// by the URL's #hash; Dash by the URL's path, for Dash Pages or a
// dcc.Location), but around the routing they behave the same:
//
// - a modified click (Ctrl/Cmd/Shift/Alt, a middle click) or a link with a
//   target is left to the browser: a new tab or window
// - the current page's link is marked current (Carbon's `active`)
// - after moving to another page in the app, the page scrolls to the top,
//   and on small screens the nav, which is open over the content, closes
//
// The header's menu button opens and closes the nav on small screens:
// Carbon wires that itself.

// Carbon's lg breakpoint: below it the side nav opens over the content
export const OVERLAY_QUERY = "(max-width: 65.98rem)";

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

// Mark each nav link in `scope` (those matching `selector`) as current or not
export function markCurrent(scope, isCurrent, selector = "cds-side-nav-link") {
    scope.querySelectorAll(selector).forEach(link => {
        const current = Boolean(isCurrent(link));
        if (link.active !== current) {
            link.active = current;
        }
    });
}

// After the user moved to another page in the app through `link`
export function afterNavigate(link) {
    window.scrollTo(0, 0);

    const nav = link?.closest?.("cds-side-nav");
    if (nav && window.matchMedia(OVERLAY_QUERY).matches) {
        nav.expanded = false;
    }
}
