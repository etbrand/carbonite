// Hash-based routing between carbon_panel()s in a carbon_page().
//
// This file is part of the bundle every component loads, so it must do
// nothing on pages that aren't a carbon_page() (no #carbon-app), and cope
// with a carbon_page() that has no panels (no default route).
//
// The side nav's behaviour around the routing (which clicks to leave to the
// browser, marking the current link, scrolling to the top and closing the
// nav on small screens) is shared with the Dash package:
// srcjs/controllers/nav.js.
import { afterNavigate, isBrowserClick, markCurrent } from "./controllers/nav.js";

function app() {
    return document.getElementById("carbon-app");
}

export function getDefaultRoute() {
    return app()?.dataset.defaultRoute || null;
}

export function getCurrentRoute() {
    const route = window.location.hash.substring(1);
    return route || getDefaultRoute();
}

// A route's URL: this page's own address with the route as its hash. Not
// "#route" resolved against the document's base: Posit Connect and Shiny
// Server give the page a <base href="_w_<worker id>/">, against which
// "#route" is the worker's URL (/_w_9a6a.../#social), not the app's.
export function routeURL(route) {
    const url = new URL(window.location.href);
    url.hash = route;
    return url.href;
}

// The nav links' hrefs, for opening one in a new tab or copying it: written
// as "#route", they'd be the worker's URLs too
export function anchorNavLinks() {
    document
        .querySelectorAll("[data-carbon-nav][data-route]")
        .forEach(link => link.setAttribute("href", routeURL(link.dataset.route)));
}

export function showPanel(id) {
    document
        .querySelectorAll(".carbon-panel")
        .forEach(el => {
            el.classList.toggle("active", el.id === id);
        });
}

// Mark the carbon_nav_item() for the route as the current page: Carbon's
// `active` property styles it (and is read before the element upgrades, if
// it hasn't yet)
export function highlightNav(route) {
    markCurrent(document, link => link.dataset.route === route, "cds-side-nav-link[data-carbon-nav]");
}

function reportRoute(route) {
    if (window.Shiny?.setInputValue) {
        Shiny.setInputValue("carbon_page", route, { priority: "event" });
    }
}

export function navigate(route) {
    if (!app()) return;

    showPanel(route);
    highlightNav(route);
    reportRoute(route);
}

// The first navigate() runs on DOMContentLoaded, before Shiny has connected
// (Shiny.setInputValue doesn't exist yet), so the server never heard the
// starting route. Report it again once the session has started: not on
// "shiny:connected", which fires before Shiny sends the server its "init"
// message. R's server takes an input sent then, but Shiny for Python's
// rejects it and ends the session. Shiny triggers this with jQuery, which
// addEventListener() listeners don't receive.
export function handleSessionInitialized() {
    if (app()) reportRoute(getCurrentRoute());
}

window.jQuery?.(document).on("shiny:sessioninitialized", handleSessionInitialized);

// Each panel's id is its route, so the browser treats "#route" as an anchor
// and scrolls the panel to the top of the viewport, hiding the start of the
// page under the fixed header. Every route change starts at the top instead.
function scrollToTop() {
    window.scrollTo(0, 0);
}

// Carbon's elements only get their layout once this bundle defines them,
// which is after the browser's first paint (the bundle is deferred), so the
// page would flash unstyled: the header select's options as a run of text,
// the nav links in a row, the content squeezed to the left. carbon-page.css
// keeps .carbon-app invisible until <html> has .carbon-ready, so reveal it
// once the Carbon elements in the app have rendered.
//
// This runs on DOMContentLoaded, when the deferred bundle has defined
// every element it's going to, so it waits for those elements' first
// render (Lit's updateComplete), then a frame for the browser to lay them
// out. A cds-* tag that's never defined (e.g. a plain cds-tab-panel) has no
// updateComplete and isn't waited for. If this never finishes, the CSS
// shows the page after 2s anyway. `nextFrame` is for tests.
export function revealWhenReady({
    nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve)),
} = {}) {
    const root = app();
    if (!root) return Promise.resolve();

    const rendering = [...root.querySelectorAll("*")]
        .filter(el => el.localName.startsWith("cds-") && el.updateComplete)
        .map(el => el.updateComplete);
    // allSettled: an element whose render failed shouldn't keep the page
    // hidden
    return Promise.allSettled(rendering)
        .then(nextFrame)
        .then(() => document.documentElement.classList.add("carbon-ready"));
}

document.addEventListener("DOMContentLoaded", () => {
    if (app()) anchorNavLinks();
    navigate(getCurrentRoute());
    revealWhenReady();
});

// Opening a link like /#about: undo the browser's jump to the panel
window.addEventListener("load", () => {
    if (app() && window.location.hash) scrollToTop();
});

// Back/forward or an edited URL: the browser has already jumped
window.addEventListener("hashchange", () => {
    if (!app()) return;
    navigate(getCurrentRoute());
    scrollToTop();
});

// Nav clicks: pushState updates the URL without the anchor jump (assigning
// location.hash would scroll) and doesn't fire hashchange, so navigate here.
// A modified click (a new tab) is left to the browser.
document.addEventListener("click", e => {
    const nav = e.target.closest?.("[data-carbon-nav]");
    if (!nav || !app() || isBrowserClick(e, nav.getAttribute("target"))) return;
    e.preventDefault();

    const route = nav.dataset.route;
    if (window.location.hash !== `#${route}`) {
        history.pushState(null, "", routeURL(route));
    }
    navigate(route);
    afterNavigate(nav);
});
