import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";

let page;

beforeAll(async () => {
    page = await import("../carbon-page.js");
});

afterEach(() => {
    delete globalThis.Shiny.setInputValue;
    history.replaceState(null, "", "#");
});

function mountApp({ defaultRoute, panels = [], nav = [] } = {}) {
    document.body.innerHTML = `
        <div id="carbon-app"${defaultRoute ? ` data-default-route="${defaultRoute}"` : ""}>
            <cds-side-nav><cds-side-nav-items>${nav
                .map(route => `<cds-side-nav-link href="#${route}" data-route="${route}" data-carbon-nav="">${route}</cds-side-nav-link>`)
                .join("")}</cds-side-nav-items></cds-side-nav>
            <main>${panels.map(id => `<div id="${id}" class="carbon-panel"></div>`).join("")}</main>
        </div>`;
}

const active = () => [...document.querySelectorAll(".carbon-panel.active")].map(el => el.id);
const highlighted = () =>
    [...document.querySelectorAll("cds-side-nav-link")].filter(link => link.active).map(link => link.dataset.route);

describe("carbon_page routing", () => {
    it("waits for the session, not just the connection", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        globalThis.Shiny.setInputValue = vi.fn();

        jQuery(document).trigger("shiny:connected");

        expect(globalThis.Shiny.setInputValue).not.toHaveBeenCalled();
    });

    it("does nothing on pages that aren't a carbon_page()", () => {
        document.body.innerHTML = `<div class="carbon-panel" id="a"></div>`;
        globalThis.Shiny.setInputValue = vi.fn();

        expect(page.getDefaultRoute()).toBeNull();
        expect(() => page.navigate("a")).not.toThrow();
        expect(globalThis.Shiny.setInputValue).not.toHaveBeenCalled();
        expect(active()).toEqual([]);
    });

    it("copes with a carbon_page() that has no panels", () => {
        mountApp();
        globalThis.Shiny.setInputValue = vi.fn();

        expect(page.getCurrentRoute()).toBeNull();
        expect(() => page.navigate(page.getCurrentRoute())).not.toThrow();
        expect(globalThis.Shiny.setInputValue).toHaveBeenCalledWith("carbon_page", null, { priority: "event" });
    });

    it("uses the default route when the URL has no hash", () => {
        mountApp({ defaultRoute: "b", panels: ["a", "b"] });

        expect(page.getCurrentRoute()).toBe("b");
    });

    it("prefers the URL hash", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        history.replaceState(null, "", "#b");

        expect(page.getCurrentRoute()).toBe("b");
    });

    it("shows only the routed panel and reports the route", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        globalThis.Shiny.setInputValue = vi.fn();

        page.navigate("a");
        page.navigate("b");

        expect(active()).toEqual(["b"]);
        expect(globalThis.Shiny.setInputValue).toHaveBeenLastCalledWith("carbon_page", "b", { priority: "event" });
    });
});

describe("carbon_page nav highlighting", () => {
    it("marks the routed nav item as the current page", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"], nav: ["a", "b"] });

        page.navigate("a");
        expect(highlighted()).toEqual(["a"]);

        page.navigate("b");
        expect(highlighted()).toEqual(["b"]);
    });

    it("highlights nothing for a route without a nav item", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "hidden"], nav: ["a"] });

        page.navigate("hidden");
        expect(highlighted()).toEqual([]);
    });

    it("follows nav clicks and back/forward", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"], nav: ["a", "b"] });
        window.scrollTo = vi.fn();
        page.navigate("a");

        document.querySelector('[data-route="b"]').click();
        expect(highlighted()).toEqual(["b"]);

        history.replaceState(null, "", "#a");
        window.dispatchEvent(new HashChangeEvent("hashchange"));
        expect(highlighted()).toEqual(["a"]);
    });

    it("closes the nav after a click on small screens, and leaves modified clicks to the browser", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"], nav: ["a", "b"] });
        window.scrollTo = vi.fn();
        window.matchMedia = vi.fn(() => ({ matches: true }));
        page.navigate("a");
        const nav = document.querySelector("cds-side-nav");
        const link = document.querySelector('[data-route="b"]');

        // Ctrl+click: a new tab, so this page stays as it is
        nav.expanded = true;
        const modified = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
        link.dispatchEvent(modified);
        expect(modified.defaultPrevented).toBe(false);
        expect(highlighted()).toEqual(["a"]);
        expect(nav.expanded).toBe(true);

        link.click();
        expect(highlighted()).toEqual(["b"]);
        expect(nav.expanded).toBe(false);
        expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    });

    it("leaves links that aren't carbon_nav_item()s alone", () => {
        mountApp({ defaultRoute: "a", panels: ["a"], nav: ["a"] });
        document.querySelector("cds-side-nav-items").insertAdjacentHTML(
            "beforeend",
            '<cds-side-nav-link href="https://example.org">Docs</cds-side-nav-link>'
        );
        const other = document.querySelector('cds-side-nav-link[href="https://example.org"]');
        other.active = true;

        page.navigate("a");
        expect(other.active).toBe(true);
    });
});

describe("carbon_page initial route", () => {
    it("reports the starting route once the Shiny session has started", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        history.replaceState(null, "", "#b");
        globalThis.Shiny.setInputValue = vi.fn();

        // Shiny triggers this with jQuery, not as a native DOM event; not
        // "shiny:connected", which comes before the session's "init"
        jQuery(document).trigger("shiny:sessioninitialized");

        expect(globalThis.Shiny.setInputValue).toHaveBeenCalledWith("carbon_page", "b", { priority: "event" });
    });

    it("reports the default route when the URL has no hash", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        globalThis.Shiny.setInputValue = vi.fn();

        jQuery(document).trigger("shiny:sessioninitialized");

        expect(globalThis.Shiny.setInputValue).toHaveBeenCalledWith("carbon_page", "a", { priority: "event" });
    });

    it("does nothing on pages that aren't a carbon_page()", () => {
        document.body.innerHTML = "";
        globalThis.Shiny.setInputValue = vi.fn();

        jQuery(document).trigger("shiny:sessioninitialized");

        expect(globalThis.Shiny.setInputValue).not.toHaveBeenCalled();
    });
});

describe("carbon_page nav links", () => {
    function mountNav() {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        const link = document.createElement("a");
        link.href = "#b";
        link.dataset.carbonNav = "";
        link.dataset.route = "b";
        link.textContent = "B";
        document.getElementById("carbon-app").prepend(link);
        return link;
    }

    it("routes without assigning location.hash, which would scroll to the panel", () => {
        const link = mountNav();
        globalThis.Shiny.setInputValue = vi.fn();
        const pushState = vi.spyOn(history, "pushState");
        const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

        link.click();

        expect(pushState).toHaveBeenCalledWith(null, "", page.routeURL("b"));
        expect(window.location.hash).toBe("#b");
        expect(active()).toEqual(["b"]);
        expect(globalThis.Shiny.setInputValue).toHaveBeenLastCalledWith("carbon_page", "b", { priority: "event" });
        expect(scrollTo).toHaveBeenCalledWith(0, 0);

        pushState.mockRestore();
        scrollTo.mockRestore();
    });

    it("doesn't add a history entry when the route is already current", () => {
        const link = mountNav();
        history.replaceState(null, "", "#b");
        const pushState = vi.spyOn(history, "pushState");
        vi.spyOn(window, "scrollTo").mockImplementation(() => {});

        link.click();

        expect(pushState).not.toHaveBeenCalled();
        expect(active()).toEqual(["b"]);
        vi.restoreAllMocks();
    });

    // Routing under the <base> is checked in a real browser (e2e's "nav links
    // keep the app's own address under a worker's <base>"): happy-dom
    // resolves pushState's URL against the address, not the <base>, as
    // browsers do
    describe("under a <base> (Posit Connect's worker path)", () => {
        let base;
        beforeEach(() => {
            base = document.createElement("base");
            base.href = "_w_9a6a72f9/";
            document.head.append(base);
        });
        afterEach(() => base.remove());

        it("points the nav links at the page's own address, not the worker's", () => {
            mountApp({ panels: ["a", "b"], nav: ["a", "b"] });

            page.anchorNavLinks();

            const hrefs = [...document.querySelectorAll("cds-side-nav-link")].map(link => link.getAttribute("href"));
            expect(hrefs).toEqual([page.routeURL("a"), page.routeURL("b")]);
            expect(hrefs.every(href => href.startsWith(window.location.origin + window.location.pathname))).toBe(true);
            expect(hrefs.some(href => href.includes("_w_"))).toBe(false);
        });
    });

    it("scrolls to the top when the hash changes another way", () => {
        mountApp({ defaultRoute: "a", panels: ["a", "b"] });
        const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
        history.replaceState(null, "", "#b");

        window.dispatchEvent(new HashChangeEvent("hashchange"));

        expect(active()).toEqual(["b"]);
        expect(scrollTo).toHaveBeenCalledWith(0, 0);
        scrollTo.mockRestore();
    });
});

describe("carbon_page reveal", () => {
    const root = document.documentElement;
    const nextFrame = () => Promise.resolve();
    afterEach(() => root.classList.remove("carbon-ready"));

    const settle = () => new Promise(resolve => setTimeout(resolve, 0));

    // Carbon elements, which (being plain elements here) are given a
    // pending first render like Lit's updateComplete; returns its resolvers
    function mountRendering(names) {
        document.body.innerHTML = `
            <div id="carbon-app">
                ${names.map(n => `<${n}></${n}>`).join("")}
                <cds-tab-panel></cds-tab-panel><div class="plain"></div>
            </div>`;
        return names.map((name, i) => {
            let finish, fail;
            document.querySelectorAll("#carbon-app > *")[i].updateComplete =
                new Promise((resolve, reject) => { finish = resolve; fail = reject; });
            return { finish, fail };
        });
    }

    it("shows the page once every Carbon element in it has rendered", async () => {
        const [header, tabs] = mountRendering(["cds-header", "cds-tabs"]);
        const done = page.revealWhenReady({ nextFrame });

        header.finish(true);
        await settle();
        expect(root.classList.contains("carbon-ready")).toBe(false);

        tabs.finish(true);
        await done;
        expect(root.classList.contains("carbon-ready")).toBe(true);
    });

    it("doesn't wait for cds-* tags that are never defined, or for plain elements", async () => {
        // Only cds-tab-panel and a div: nothing to wait for
        mountRendering([]);
        await page.revealWhenReady({ nextFrame });
        expect(root.classList.contains("carbon-ready")).toBe(true);
    });

    it("waits a frame after rendering, for the browser to lay it out", async () => {
        const [header] = mountRendering(["cds-header"]);
        let frame;
        const done = page.revealWhenReady({ nextFrame: () => new Promise(resolve => { frame = resolve; }) });

        header.finish(true);
        await settle();
        expect(root.classList.contains("carbon-ready")).toBe(false);
        frame();
        await done;
        expect(root.classList.contains("carbon-ready")).toBe(true);
    });

    it("still shows the page if an element fails to render", async () => {
        const [header] = mountRendering(["cds-header"]);
        const done = page.revealWhenReady({ nextFrame });
        header.fail(new Error("render failed"));
        await done;
        expect(root.classList.contains("carbon-ready")).toBe(true);
    });

    it("does nothing on pages that aren't a carbon_page()", async () => {
        document.body.innerHTML = `<cds-tabs></cds-tabs>`;
        await page.revealWhenReady({ nextFrame });
        expect(root.classList.contains("carbon-ready")).toBe(false);
    });
});
