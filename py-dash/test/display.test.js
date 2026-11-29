import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Accordion from "../src/components/Accordion.js";
import AccordionItem from "../src/components/AccordionItem.js";
import Column, { columnClasses } from "../src/components/Column.js";
import DismissibleTag from "../src/components/DismissibleTag.js";
import ExpandableTile from "../src/components/ExpandableTile.js";
import Grid from "../src/components/Grid.js";
import Icon from "../src/components/Icon.js";
import OperationalTag from "../src/components/OperationalTag.js";
import SelectableTag from "../src/components/SelectableTag.js";
import Tabs from "../src/components/Tabs.js";
import Tag from "../src/components/Tag.js";
import Tile from "../src/components/Tile.js";

const h = React.createElement;
const ICON = { view_box: "0 0 32 32", svg: '<path d="M0 0h32v32H0z"/>', size: 16 };

// Carbon isn't loaded: the tests stand in for it, setting what it would and
// firing its events
const fire = (el, type, options = {}) => {
    const event = new CustomEvent(type, { bubbles: true, composed: true, cancelable: true, ...options });
    act(() => {
        el.dispatchEvent(event);
    });
    return event;
};

describe("Tile", () => {
    beforeEach(() => {
        window.history.replaceState({}, "", "/");
        window.scrollTo = vi.fn();
    });

    it("is a cds-tile, or a cds-clickable-tile with href", () => {
        const plain = render(Tile, { id: "t", children: "Revenue", className: "kpi" });
        const tile = plain.container.querySelector("cds-tile#t");
        expect(tile.textContent).toBe("Revenue");
        expect(tile.getAttribute("class")).toBe("kpi");

        const link = render(Tile, { href: "https://example.org", target: "_blank", children: "Docs" });
        const clickable = link.container.querySelector("cds-clickable-tile");
        expect(clickable.getAttribute("href")).toBe("https://example.org");
        expect(clickable.getAttribute("target")).toBe("_blank");
    });

    it("moves to a page in the app without reloading", () => {
        const pushstate = vi.fn();
        window.addEventListener("_dashprivate_pushstate", pushstate);
        const { container } = render(Tile, { href: "/reports", children: "Reports" });

        const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
        act(() => container.querySelector("cds-clickable-tile").dispatchEvent(event));

        expect(event.defaultPrevented).toBe(true);
        expect(window.location.pathname).toBe("/reports");
        expect(pushstate).toHaveBeenCalledTimes(1);
        window.removeEventListener("_dashprivate_pushstate", pushstate);
    });

    it("leaves other sites to the browser", () => {
        const { container } = render(Tile, { href: "https://example.org/", children: "Docs" });
        const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
        act(() => container.querySelector("cds-clickable-tile").dispatchEvent(event));

        expect(event.defaultPrevented).toBe(false);
    });
});

describe("ExpandableTile", () => {
    it("puts the summary above the fold and the children below", () => {
        const { container } = render(ExpandableTile, { summary: "Summary", children: "More", interactive: true, setProps: vi.fn() });
        const tile = container.querySelector("cds-expandable-tile");

        expect(tile.querySelector('cds-tile-above-the-fold-content[slot="above-the-fold-content"]').textContent).toBe("Summary");
        expect(tile.querySelector("cds-tile-below-the-fold-content").textContent).toBe("More");
        expect(tile.hasAttribute("with-interactive")).toBe(true);
        expect(tile.expanded).toBe(false);
    });

    it("reports the user expanding it, and follows `expanded`", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(ExpandableTile, { summary: "S", setProps });
        const tile = container.querySelector("cds-expandable-tile");

        tile.expanded = true;
        fire(tile, "cds-expandable-tile-toggled");
        expect(setProps).toHaveBeenLastCalledWith({ expanded: true });

        rerender({ summary: "S", expanded: false, setProps });
        expect(tile.expanded).toBe(false);
    });
});

describe("Accordion", () => {
    it("passes size, alignment and flush to Carbon", () => {
        const { container } = render(Accordion, { size: "lg", align: "start", flush: true, children: "x" });
        const el = container.querySelector("cds-accordion");

        expect(el.getAttribute("size")).toBe("lg");
        expect(el.getAttribute("alignment")).toBe("start");
        expect(el.hasAttribute("isflush")).toBe(true);
    });

    it("item: title in Carbon's title slot, open reported and followed", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(AccordionItem, { title: "Details", children: "Body", disabled: true, setProps });
        const item = container.querySelector("cds-accordion-item");

        expect(item.querySelector('span[slot="title"]').textContent).toBe("Details");
        expect(item.hasAttribute("disabled")).toBe(true);
        expect(item.hasAttribute("title")).toBe(false);

        item.open = true;
        fire(item, "cds-accordion-item-toggled");
        expect(setProps).toHaveBeenLastCalledWith({ open: true });

        rerender({ title: "Details", open: false, setProps });
        expect(item.open).toBe(false);
    });
});

describe("Tabs", () => {
    const TABS = [
        { label: "Overview", value: "overview" },
        { label: "Data", value: "data" },
        { label: "Admin", value: "admin", disabled: true }
    ];

    it("renders a tab per entry, each pointing at its panel", () => {
        const { container } = render(Tabs, {
            id: "t",
            tabs: TABS,
            value: "data",
            children: [h("p", { key: "a" }, "Overview panel"), h("p", { key: "b" }, "Data panel"), h("p", { key: "c" }, "Admin panel")],
            setProps: vi.fn()
        });
        const tabs = [...container.querySelectorAll("cds-tabs#t > cds-tab")];

        expect(tabs.map(tab => [tab.getAttribute("value"), tab.textContent, tab.getAttribute("target"), tab.hasAttribute("disabled")])).toEqual([
            ["overview", "Overview", "t-panel-0", false],
            ["data", "Data", "t-panel-1", false],
            ["admin", "Admin", "t-panel-2", true]
        ]);
        // Only the selected tab's panel shows
        const panels = [...container.querySelectorAll(".carbonite-tab-panel")];
        expect(panels.map(panel => [panel.id, panel.hidden])).toEqual([
            ["t-panel-0", true],
            ["t-panel-1", false],
            ["t-panel-2", true]
        ]);
        expect(container.querySelector("cds-tabs").value).toBe("data");
    });

    it("selects the first enabled tab without a value, and tells Dash", () => {
        const setProps = vi.fn();
        const { container } = render(Tabs, { tabs: [{ label: "Off", value: "off", disabled: true }, ...TABS], setProps });

        expect(container.querySelector("cds-tabs").value).toBe("overview");
        expect(setProps).toHaveBeenCalledWith({ value: "overview" });
    });

    it("reports the user's tab, and follows `value`", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Tabs, { tabs: TABS, value: "overview", setProps });
        const el = container.querySelector("cds-tabs");

        el.value = "data";
        fire(el, "cds-tabs-selected");
        expect(setProps).toHaveBeenLastCalledWith({ value: "data" });

        rerender({ tabs: TABS, value: "overview", setProps });
        expect(el.value).toBe("overview");
    });

    it("is just the row of tabs without children", () => {
        const { container } = render(Tabs, { tabs: TABS, value: "data", setProps: vi.fn() });

        expect(container.querySelectorAll(".carbonite-tab-panel")).toHaveLength(0);
        expect(container.querySelector("cds-tab").hasAttribute("target")).toBe(false);
    });
});

describe("tags", () => {
    it("Tag: label as content, with type, size, icon and disabled", () => {
        const { container } = render(Tag, { children: "Beta", type: "blue", size: "lg", icon: ICON, disabled: true });
        const tag = container.querySelector("cds-tag");

        expect(tag.textContent).toBe("Beta");
        expect(tag.getAttribute("type")).toBe("blue");
        expect(tag.getAttribute("size")).toBe("lg");
        expect(tag.hasAttribute("disabled")).toBe(true);
        expect(tag.querySelector('svg[slot="icon"]')).not.toBeNull();
    });

    it("SelectableTag: label as `text`, selected reported and followed", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(SelectableTag, { label: "R", setProps });
        const tag = container.querySelector("cds-selectable-tag");

        expect(tag.getAttribute("text")).toBe("R");
        expect(tag.selected).toBe(false);

        tag.selected = true;
        fire(tag, "cds-selectable-tag-selected");
        expect(setProps).toHaveBeenLastCalledWith({ selected: true });

        rerender({ label: "R", selected: false, setProps });
        expect(tag.selected).toBe(false);
    });

    it("DismissibleTag: dismissed reported, and shown again by a callback", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DismissibleTag, { label: "Filter", type: "red", setProps });
        const tag = container.querySelector("cds-dismissible-tag");

        expect(tag.getAttribute("text")).toBe("Filter");
        expect(tag.open).toBe(true);

        tag.open = false;
        fire(tag, "cds-dismissible-tag-closed");
        expect(setProps).toHaveBeenLastCalledWith({ dismissed: true });

        rerender({ label: "Filter", dismissed: false, setProps });
        expect(tag.open).toBe(true);
    });

    it("OperationalTag: counts clicks, and stops Carbon selecting it", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(OperationalTag, { label: "Open", setProps });
        const tag = container.querySelector("cds-operational-tag");

        const event = fire(tag, "cds-operational-tag-beingselected");
        expect(event.defaultPrevented).toBe(true);
        expect(setProps).toHaveBeenLastCalledWith({ n_clicks: 1 });

        rerender({ label: "Open", n_clicks: 1, setProps });
        fire(tag, "cds-operational-tag-beingselected");
        expect(setProps).toHaveBeenLastCalledWith({ n_clicks: 2 });
    });
});

describe("Icon", () => {
    it("is decorative without a title", () => {
        const { container } = render(Icon, { id: "i", icon: ICON, className: "big" });
        const svg = container.querySelector("svg#i");

        expect(svg.getAttribute("aria-hidden")).toBe("true");
        expect(svg.getAttribute("class")).toBe("carbon-icon big");
        expect(svg.getAttribute("viewBox")).toBe("0 0 32 32");
    });

    it("is an image screen readers announce with a title, escaped", () => {
        const { container } = render(Icon, { icon: ICON, title: "Warnings <3" });
        const svg = container.querySelector("svg");

        expect(svg.getAttribute("role")).toBe("img");
        expect(svg.hasAttribute("aria-hidden")).toBe(false);
        expect(svg.querySelector("title").textContent).toBe("Warnings <3");
    });

    it("renders nothing without an icon", () => {
        const { container } = render(Icon, {});
        expect(container.innerHTML).toBe("");
    });
});

describe("Grid and Column", () => {
    it("Grid: Carbon's grid class, with a row gap from the spacing scale", () => {
        const { container } = render(Grid, { row_gap: 7, children: "x" });
        const grid = container.querySelector(".cds--css-grid");

        expect(grid.style.rowGap).toBe("var(--cds-spacing-07, 2rem)");
    });

    it("Column: a number spans that many columns, up to each breakpoint's grid", () => {
        expect(columnClasses(6)).toEqual(["cds--sm:col-span-4", "cds--md:col-span-6", "cds--lg:col-span-6", "cds--xlg:col-span-6", "cds--max:col-span-6"]);
        expect(columnClasses({ md: 4, lg: 8, nope: 3 })).toEqual(["cds--md:col-span-4", "cds--lg:col-span-8"]);
        expect(columnClasses(undefined)).toEqual([]);

        const { container } = render(Column, { width: { lg: 8 }, className: "x", children: "c" });
        expect(container.firstElementChild.className).toBe("cds--css-grid-column cds--lg:col-span-8 x");
    });
});
