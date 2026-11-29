import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NavItem from "../src/components/NavItem.js";
import SideNav from "../src/components/SideNav.js";
import { internalUrl, isBrowserClick, isCurrent } from "../src/navigation.js";

const h = React.createElement;

// A click on the link, as it reaches the host element from Carbon's <a>
function click(el, options = {}) {
    const event = new MouseEvent("click", { bubbles: true, composed: true, cancelable: true, button: 0, ...options });
    act(() => {
        el.dispatchEvent(event);
    });
    return event;
}

beforeEach(() => {
    window.history.replaceState({}, "", "/");
    window.scrollTo = vi.fn();
    window.matchMedia = vi.fn(() => ({ matches: false }));
});

afterEach(() => {
    window.history.replaceState({}, "", "/");
});

describe("navigation helpers", () => {
    it("treats same-origin links as internal", () => {
        expect(internalUrl("/sales").pathname).toBe("/sales");
        expect(internalUrl("#top").hash).toBe("#top");
        expect(internalUrl("https://example.org/")).toBeNull();
        expect(internalUrl("")).toBeNull();
    });

    it("leaves modified clicks and other targets to the browser", () => {
        const plain = { defaultPrevented: false, button: 0 };

        expect(isBrowserClick(plain)).toBe(false);
        expect(isBrowserClick(plain, "_self")).toBe(false);
        expect(isBrowserClick(plain, "_blank")).toBe(true);
        expect(isBrowserClick({ ...plain, ctrlKey: true })).toBe(true);
        expect(isBrowserClick({ ...plain, metaKey: true })).toBe(true);
        expect(isBrowserClick({ ...plain, button: 1 })).toBe(true);
    });

    it("matches the current path, ignoring a trailing slash", () => {
        const location = { pathname: "/sales/", hash: "" };

        expect(isCurrent("/sales", location)).toBe(true);
        expect(isCurrent("/sales/q1", location)).toBe(false);
        expect(isCurrent("/", { pathname: "/", hash: "" })).toBe(true);
        expect(isCurrent("https://example.org/sales", location)).toBe(false);
    });

    it("needs the hash to match for a link with a hash", () => {
        expect(isCurrent("#costs", { pathname: "/", hash: "#costs" })).toBe(true);
        expect(isCurrent("#costs", { pathname: "/", hash: "#sales" })).toBe(false);
    });
});

describe("NavItem", () => {
    it("renders a cds-side-nav-link with its href and label", () => {
        const { container } = render(NavItem, { id: "nav-sales", href: "/sales", children: "Sales", className: "x" });
        const el = container.querySelector("cds-side-nav-link");

        expect(el.id).toBe("nav-sales");
        expect(el.getAttribute("href")).toBe("/sales");
        expect(el.textContent).toBe("Sales");
        expect(el.getAttribute("class")).toBe("x");
    });

    it("navigates in the page and tells Dash", () => {
        const pushstate = vi.fn();
        window.addEventListener("_dashprivate_pushstate", pushstate);
        const { container } = render(NavItem, { href: "/sales", children: "Sales" });

        const event = click(container.querySelector("cds-side-nav-link"));

        expect(event.defaultPrevented).toBe(true);
        expect(window.location.pathname).toBe("/sales");
        expect(pushstate).toHaveBeenCalledTimes(1);
        expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
        window.removeEventListener("_dashprivate_pushstate", pushstate);
    });

    it("doesn't add a history entry for the page already shown", () => {
        window.history.replaceState({}, "", "/sales");
        const pushstate = vi.fn();
        window.addEventListener("_dashprivate_pushstate", pushstate);
        const { container } = render(NavItem, { href: "/sales", children: "Sales" });

        click(container.querySelector("cds-side-nav-link"));
        expect(pushstate).not.toHaveBeenCalled();
        window.removeEventListener("_dashprivate_pushstate", pushstate);
    });

    it("leaves other sites, new tabs and modified clicks to the browser", () => {
        const external = render(NavItem, { href: "https://example.org/", children: "Docs" });
        expect(click(external.container.querySelector("cds-side-nav-link")).defaultPrevented).toBe(false);

        const newTab = render(NavItem, { href: "/sales", target: "_blank", children: "Sales" });
        const newTabLink = newTab.container.querySelector("cds-side-nav-link");
        expect(newTabLink.getAttribute("target")).toBe("_blank");
        expect(click(newTabLink).defaultPrevented).toBe(false);

        const modified = render(NavItem, { href: "/sales", children: "Sales" });
        expect(click(modified.container.querySelector("cds-side-nav-link"), { ctrlKey: true }).defaultPrevented).toBe(false);

        expect(window.location.pathname).toBe("/");
    });

    it("is active while its page is shown, following navigation", () => {
        const { container } = render(SideNav, {
            children: [h(NavItem, { key: "a", href: "/", children: "Home" }), h(NavItem, { key: "b", href: "/sales", children: "Sales" })]
        });
        const [home, sales] = container.querySelectorAll("cds-side-nav-link");

        expect([home.active, sales.active]).toEqual([true, false]);

        click(sales);
        expect([home.active, sales.active]).toEqual([false, true]);

        // Back: the browser fires popstate
        act(() => {
            window.history.replaceState({}, "", "/");
            window.dispatchEvent(new PopStateEvent("popstate"));
        });
        expect([home.active, sales.active]).toEqual([true, false]);
    });

    it("closes the side nav after a click on small screens only", () => {
        const { container } = render(SideNav, { children: h(NavItem, { href: "/sales", children: "Sales" }) });
        const nav = container.querySelector("cds-side-nav");
        const link = container.querySelector("cds-side-nav-link");

        nav.expanded = true;
        click(link);
        expect(nav.expanded).toBe(true);

        window.matchMedia = vi.fn(() => ({ matches: true }));
        window.history.replaceState({}, "", "/");
        click(link);
        expect(nav.expanded).toBe(false);
        expect(window.matchMedia).toHaveBeenCalledWith("(max-width: 65.98rem)");
    });
});

describe("SideNav", () => {
    it("wraps its items in Carbon's nav list", () => {
        const { container } = render(SideNav, { id: "nav", children: h(NavItem, { href: "/", children: "Home" }) });
        const nav = container.querySelector("cds-side-nav#nav");

        expect(nav.getAttribute("aria-label")).toBe("Side navigation");
        expect(nav.querySelector(":scope > cds-side-nav-items > cds-side-nav-link")).not.toBeNull();
    });
});

describe("NavItem icon and SideNav rail", () => {
    const icon = { view_box: "0 0 32 32", svg: '<path d="M0 0h32v32H0z"/>', size: 16 };

    it("puts an icon in Carbon's title-icon slot, before the label", () => {
        const { container } = render(NavItem, { href: "/", icon, children: "Home" });
        const link = container.querySelector("cds-side-nav-link");
        const svg = link.firstElementChild;

        expect(svg.localName).toBe("svg");
        expect(svg.getAttribute("slot")).toBe("title-icon");
        expect(svg.getAttribute("viewBox")).toBe("0 0 32 32");
        expect(svg.getAttribute("width")).toBe("16");
        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.getAttribute("fill")).toBe("currentColor");
        expect(svg.innerHTML).toBe('<path d="M0 0h32v32H0z"></path>');
        expect(link.textContent).toBe("Home");
    });

    it("has no icon unless given one", () => {
        const { container } = render(NavItem, { href: "/", children: "Home" });

        expect(container.querySelector("svg")).toBeNull();
    });

    it("sets collapse-mode only for a rail", () => {
        const full = render(SideNav, {});
        expect(full.container.querySelector("cds-side-nav").hasAttribute("collapse-mode")).toBe(false);

        const rail = render(SideNav, { rail: true });
        expect(rail.container.querySelector("cds-side-nav").getAttribute("collapse-mode")).toBe("rail");
    });
});
