import { describe, expect, it, vi } from "vitest";
import MenuButton from "../src/components/MenuButton.js";
import OverflowMenu from "../src/components/OverflowMenu.js";

const ICON = { view_box: "0 0 32 32", svg: '<path d="M0 0h32v32H0z"/>', size: 16 };
const ITEMS = [
    "Edit",
    { label: "Copy", value: 2, icon: ICON, shortcut: "Ctrl+C" },
    { label: "Locked", value: "locked", disabled: true },
    { divider: true },
    { label: "Export as", items: [{ label: "CSV", value: "csv" }, "PDF"] },
    { label: "Delete", value: "delete", danger: true }
];

// Carbon isn't loaded: a chosen item fires a plain click, as Carbon's do
const click = node =>
    act(() => {
        node.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    });

describe("MenuButton", () => {
    it("sets Carbon's properties, and renders the items, keyed by position", () => {
        const { container } = render(MenuButton, { id: "actions", label: "Actions", items: ITEMS, kind: "ghost", menu_alignment: "top", setProps: vi.fn() });
        const el = container.querySelector("cds-menu-button#actions");
        const menu = el.querySelector(":scope > cds-menu");

        expect(el).toMatchObject({ label: "Actions", kind: "ghost", size: "lg", menuAlignment: "top", disabled: false });
        expect(menu.getAttribute("label")).toBe("Actions");
        expect(
            [...menu.children].map(item => [item.tagName.toLowerCase(), item.getAttribute("label"), item.dataset.value ?? null])
        ).toEqual([
            ["cds-menu-item", "Edit", "0"],
            ["cds-menu-item", "Copy", "1"],
            ["cds-menu-item", "Locked", "2"],
            ["cds-menu-item-divider", null, null],
            ["cds-menu-item", "Export as", null],
            ["cds-menu-item", "Delete", "5"]
        ]);

        const [, copy, locked, , exportAs, del] = menu.children;
        expect(copy.getAttribute("shortcut")).toBe("Ctrl+C");
        expect(copy.querySelector("svg").getAttribute("slot")).toBe("render-icon");
        expect(locked.hasAttribute("disabled")).toBe(true);
        expect(del.getAttribute("kind")).toBe("danger");
        expect([...exportAs.querySelectorAll('[slot="submenu"] > cds-menu-item')].map(item => item.dataset.value)).toEqual(["4.0", "4.1"]);
    });

    it("reports the chosen item's value and counts choices, the same item again too", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(MenuButton, { label: "Actions", items: ITEMS, setProps });
        const item = key => container.querySelector(`[data-value="${key}"]`);

        click(item("1"));
        expect(setProps).toHaveBeenLastCalledWith({ value: 2, n_clicks: 1 });
        rerender({ label: "Actions", items: ITEMS, value: 2, n_clicks: 1, setProps });

        click(item("1"));
        expect(setProps).toHaveBeenLastCalledWith({ value: 2, n_clicks: 2 });

        click(item("4.1"));
        expect(setProps).toHaveBeenLastCalledWith({ value: "PDF", n_clicks: 2 });
        click(item("0"));
        expect(setProps).toHaveBeenLastCalledWith({ value: "Edit", n_clicks: 2 });
    });

    it("ignores disabled items and the submenu opener", () => {
        const setProps = vi.fn();
        const { container } = render(MenuButton, { label: "Actions", items: ITEMS, setProps });

        click(container.querySelector('[data-value="2"]'));
        click(container.querySelector('[label="Export as"]'));
        expect(setProps).not.toHaveBeenCalled();
    });
});

describe("OverflowMenu", () => {
    it("is Carbon's newer overflow menu, with vertical dots by default", () => {
        const { container } = render(OverflowMenu, { id: "more", items: ["Rename"], setProps: vi.fn() });
        const el = container.querySelector("cds-overflow-menu#more");
        const icon = el.querySelector(':scope > svg[slot="icon"]');

        expect(el.hasAttribute("enable-v12-overflowmenu")).toBe(true);
        expect(el).toMatchObject({ label: "Options", size: "md", menuAlignment: "bottom-start" });
        expect(icon.innerHTML).toContain("circle");
        expect(el.querySelector("cds-menu > cds-menu-item").getAttribute("label")).toBe("Rename");
    });

    it("takes another icon, and reports choices like MenuButton", () => {
        const setProps = vi.fn();
        const { container } = render(OverflowMenu, { items: [{ label: "Rename", value: "rename" }], icon: ICON, setProps });

        expect(container.querySelector('svg[slot="icon"]').innerHTML).toContain("path");
        click(container.querySelector('[data-value="0"]'));
        expect(setProps).toHaveBeenCalledWith({ value: "rename", n_clicks: 1 });
    });
});
