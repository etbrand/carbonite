import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import Page from "../src/components/Page.js";

const h = React.createElement;

afterEach(() => {
    document.documentElement.removeAttribute("data-carbon-theme");
});

describe("Page", () => {
    it("renders a Carbon header with the title, then the content in <main>", () => {
        const { container } = render(Page, { id: "app", title: "Sales", children: h("p", null, "Hello") });
        const page = container.querySelector("#app");
        const name = page.querySelector("cds-header > cds-header-name");

        expect(page.className).toBe("carbonite-page");
        expect(name.getAttribute("href")).toBe("#");
        expect(name.hasAttribute("class")).toBe(false);
        expect(name.querySelector(".carbonite-header-title").textContent).toBe("Sales");
        expect(name.querySelector(".carbonite-header-logo")).toBeNull();
        expect(page.querySelector("main.carbonite-page__main > p").textContent).toBe("Hello");
        expect(page.querySelector(".carbonite-header-content")).toBeNull();
    });

    it("puts a logo before the title, hidden from screen readers", () => {
        const { container } = render(Page, { title: "Sales", logo: h("img", { src: "logo.svg", alt: "" }) });
        const name = container.querySelector("cds-header-name");
        const [logo, title] = name.children;

        expect(name.getAttribute("class")).toBe("carbonite-header-name--logo");
        expect(logo.className).toBe("carbonite-header-logo");
        expect(logo.getAttribute("aria-hidden")).toBe("true");
        expect(logo.querySelector("img").getAttribute("src")).toBe("logo.svg");
        expect(title.className).toBe("carbonite-header-title");
    });

    it("puts header_content on the right of the header", () => {
        const { container } = render(Page, { header_content: h("button", { id: "help" }, "Help") });
        const area = container.querySelector("cds-header > .carbonite-header-content");

        expect(area.classList.contains("cds--header__global")).toBe(true);
        expect(area.querySelector("#help")).not.toBeNull();
    });

    it("has no menu button or sidebar layout without a sidebar", () => {
        const { container } = render(Page, {});

        expect(container.querySelector("cds-header-menu-button")).toBeNull();
        expect(container.querySelector(".carbonite-page--sidebar")).toBeNull();
    });

    it("puts the sidebar after the header, with a labelled menu button", () => {
        const { container } = render(Page, {
            sidebar: h("cds-side-nav", { id: "nav" }),
            children: h("p", null, "Hello")
        });
        const page = container.querySelector(".carbonite-page");
        const button = page.querySelector("cds-header > cds-header-menu-button");

        expect(page.classList.contains("carbonite-page--sidebar")).toBe(true);
        expect(button.getAttribute("button-label-active")).toBe("Close menu");
        expect(button.getAttribute("button-label-inactive")).toBe("Open menu");
        // The menu button comes before the header name, as in Carbon's shell
        expect(button.nextElementSibling.localName).toBe("cds-header-name");
        expect([...page.children].map(el => el.localName)).toEqual(["cds-header", "cds-side-nav", "main"]);
    });

    it("sets the theme on <html>, and restores it when unmounted", () => {
        const root = document.documentElement;
        root.setAttribute("data-carbon-theme", "g10");

        const { rerender, unmount } = render(Page, {});
        expect(root.getAttribute("data-carbon-theme")).toBe("white");

        rerender({ theme: "g100" });
        expect(root.getAttribute("data-carbon-theme")).toBe("g100");

        unmount();
        expect(root.getAttribute("data-carbon-theme")).toBe("g10");
    });

    it("removes the theme when unmounted if there was none", () => {
        const { unmount } = render(Page, { theme: "g90" });

        unmount();
        expect(document.documentElement.hasAttribute("data-carbon-theme")).toBe(false);
    });
});
