import React from "react";
import { describe, expect, it, vi } from "vitest";
import Button from "../src/components/Button.js";
import ContentSwitcher from "../src/components/ContentSwitcher.js";
import Slider from "../src/components/Slider.js";
import TimePicker from "../src/components/TimePicker.js";

const h = React.createElement;
const ICON = { view_box: "0 0 32 32", svg: '<path d="M0 0h32v32H0z"/>', size: 16 };

// Carbon isn't loaded: the tests stand in for it, setting what it would and
// firing its events
const fire = (el, type, detail) =>
    act(() => {
        el.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
    });

describe("Button icon", () => {
    it("puts the icon in Carbon's icon slot, after the label", () => {
        const { container } = render(Button, { children: "Add", icon: ICON, setProps: vi.fn() });
        const svg = container.querySelector("cds-button > svg");

        expect(svg.getAttribute("slot")).toBe("icon");
        expect(svg.getAttribute("viewBox")).toBe("0 0 32 32");
        expect(container.querySelector("cds-button").textContent).toBe("Add");
    });
});

describe("Slider", () => {
    it("sets the limits and labels as properties, with a number box", () => {
        const { container } = render(Slider, {
            id: "bins",
            value: 30,
            min: 1,
            max: 50,
            step: 2,
            label: "Bins",
            min_label: "few",
            hide_text_input: true,
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-slider#bins");

        expect(el).toMatchObject({ min: 1, max: 50, step: 2, labelText: "Bins", minLabel: "few", hideTextInput: true, disabled: false, value: 30 });
        expect(el.hasAttribute("value-upper")).toBe(false);
        expect([...el.querySelectorAll("cds-slider-input")].map(box => box.getAttribute("aria-label"))).toEqual(["Bins"]);
    });

    it("is a range slider for [start, end], with Carbon's two number boxes", () => {
        const { container } = render(Slider, { value: [200, 800], max: 1000, label: "Price", setProps: vi.fn() });
        const el = container.querySelector("cds-slider");
        const boxes = [...el.querySelectorAll("cds-slider-input")];

        expect(el.getAttribute("value-upper")).toBe("800");
        expect([el.value, el.unstable_valueUpper]).toEqual([200, 800]);
        expect(boxes.map(box => [box.getAttribute("slot"), box.id, box.getAttribute("aria-label")])).toEqual([
            ["lower-input", "", "Price start"],
            [null, "upper", "Price end"]
        ]);
    });

    it("reports a drag when the handle is let go, by default", () => {
        const setProps = vi.fn();
        const { container } = render(Slider, { value: 10, setProps });
        const el = container.querySelector("cds-slider");

        el.value = 15;
        fire(el, "cds-slider-changed", { value: 15, intermediate: true });
        expect(setProps).not.toHaveBeenCalled();

        fire(el, "cds-slider-changed", { value: 15 });
        expect(setProps).toHaveBeenCalledWith({ value: 15 });
    });

    it("reports every step with updatemode='drag'", () => {
        const setProps = vi.fn();
        const { container } = render(Slider, { value: [1, 9], updatemode: "drag", setProps });
        const el = container.querySelector("cds-slider");

        el.unstable_valueUpper = 7;
        fire(el, "cds-slider-changed", { value: 7, intermediate: true });
        expect(setProps).toHaveBeenCalledWith({ value: [1, 7] });
    });

    it("follows values from callbacks without reporting them back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Slider, { value: [1, 9], setProps });
        const el = container.querySelector("cds-slider");

        rerender({ value: [3, 4], setProps });
        expect([el.value, el.unstable_valueUpper]).toEqual([3, 4]);
        expect(setProps).not.toHaveBeenCalled();
    });

    it("sets new limits before a new value", () => {
        const order = [];
        const { container, rerender } = render(Slider, { value: 5, max: 10, setProps: vi.fn() });
        const el = container.querySelector("cds-slider");
        let max = el.max;
        let value = el.value;
        Object.defineProperty(el, "max", { get: () => max, set: v => (order.push("max"), (max = v)) });
        Object.defineProperty(el, "value", { get: () => value, set: v => (order.push("value"), (value = v)) });

        rerender({ value: 50, max: 100, setProps: vi.fn() });
        expect(order).toEqual(["max", "value"]);
    });
});

describe("TimePicker", () => {
    const select = el => el.querySelector("cds-time-picker-select");

    it("has AM/PM on a 12-hour clock, and shows `value` on it", () => {
        const { container } = render(TimePicker, { id: "t", value: "14:05", label: "Start", setProps: vi.fn() });
        const el = container.querySelector("cds-time-picker#t");

        expect(el.dataset.clock).toBe("12");
        expect(el).toMatchObject({ labelText: "Start", placeholder: "hh:mm", invalidText: "Enter a time like 9:30, then choose AM or PM." });
        expect([el.value, select(el).value]).toEqual(["2:05", "PM"]);
        expect([...select(el).querySelectorAll("cds-select-item")].map(item => item.getAttribute("value"))).toEqual(["AM", "PM"]);
    });

    it("has no AM/PM on a 24-hour clock, and Carbon's 24-hour pattern", () => {
        const { container } = render(TimePicker, { value: "09:30", clock: "24", setProps: vi.fn() });
        const el = container.querySelector("cds-time-picker");

        expect(select(el)).toBeNull();
        expect(el.value).toBe("09:30");
        expect(el.pattern).toBe("([01]?[0-9]|2[0-3]):[0-5][0-9]");
        expect(el.invalidText).toBe("Enter a 24-hour time like 14:30.");
    });

    it("reports times as the user types and picks AM/PM, and None for text that isn't a time", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(TimePicker, { value: "09:30", setProps });
        const el = container.querySelector("cds-time-picker");

        el.value = "9:3";
        fire(el, "change");
        expect(setProps).toHaveBeenLastCalledWith({ value: null });
        rerender({ value: null, setProps });
        // The user's text stays
        expect(el.value).toBe("9:3");

        el.value = "9:45";
        fire(el, "change");
        expect(setProps).toHaveBeenLastCalledWith({ value: "09:45" });
        rerender({ value: "09:45", setProps });

        select(el).value = "PM";
        fire(select(el), "cds-select-selected");
        expect(setProps).toHaveBeenLastCalledWith({ value: "21:45" });
    });

    it("disables AM/PM with the picker", () => {
        const { container, rerender } = render(TimePicker, { disabled: true, setProps: vi.fn() });
        const el = container.querySelector("cds-time-picker");
        expect([el.disabled, select(el).disabled]).toEqual([true, true]);

        rerender({ disabled: false, setProps: vi.fn() });
        expect([el.disabled, select(el).disabled]).toEqual([false, false]);
    });
});

describe("ContentSwitcher", () => {
    const OPTIONS = [
        { label: "Chart", value: "chart" },
        { label: "Table", value: "table" },
        { label: "Map", value: "map", disabled: true }
    ];
    const PANELS = [h("p", { key: "a" }, "Chart panel"), h("p", { key: "b" }, "Table panel"), h("p", { key: "c" }, "Map panel")];

    it("renders an option per entry, each pointing at its panel", () => {
        const { container } = render(ContentSwitcher, {
            id: "view",
            options: OPTIONS,
            value: "table",
            size: "sm",
            low_contrast: true,
            children: PANELS,
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-content-switcher#view");
        const items = [...el.querySelectorAll("cds-content-switcher-item")];

        expect(el).toMatchObject({ size: "sm", lowContrast: true });
        expect(el.getAttribute("selected-index")).toBe("1");
        expect(items.map(item => [item.getAttribute("value"), item.textContent, item.getAttribute("target"), item.hasAttribute("disabled")])).toEqual([
            ["chart", "Chart", "view-panel-0", false],
            ["table", "Table", "view-panel-1", false],
            ["map", "Map", "view-panel-2", true]
        ]);
        expect(items.map(item => item.hasAttribute("selected"))).toEqual([false, true, false]);
        expect([0, 1, 2].map(i => container.querySelector(`#view-panel-${i}`).hidden)).toEqual([true, false, true]);
    });

    it("selects the first enabled option without a value, and tells Dash", () => {
        const setProps = vi.fn();
        render(ContentSwitcher, { options: [{ label: "A", value: "a", disabled: true }, { label: "B", value: "b" }], setProps });

        expect(setProps).toHaveBeenCalledWith({ value: "b" });
    });

    it("reports the user's choice", () => {
        const setProps = vi.fn();
        const { container } = render(ContentSwitcher, { options: OPTIONS, value: "chart", setProps });
        const el = container.querySelector("cds-content-switcher");
        const [chart, table] = el.querySelectorAll("cds-content-switcher-item");

        // As Carbon does on a click
        chart.selected = false;
        table.selected = true;
        fire(el, "cds-content-switcher-selected");
        expect(setProps).toHaveBeenCalledWith({ value: "table" });
    });

    it("selects a value from a callback, showing its panel, without reporting it", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(ContentSwitcher, { id: "v", options: OPTIONS, value: "chart", children: PANELS, setProps });
        const el = container.querySelector("cds-content-switcher");

        rerender({ id: "v", options: OPTIONS, value: "table", children: PANELS, setProps });
        expect(el.value).toBe("table");
        expect([...el.querySelectorAll("cds-content-switcher-item")].map(item => item.selected)).toEqual([false, true, false]);
        expect([0, 1, 2].map(i => container.querySelector(`#v-panel-${i}`).hidden)).toEqual([true, false, true]);
        expect(setProps).not.toHaveBeenCalled();
    });

    it("is icon-only when every option has an icon, with the labels as tooltips", () => {
        const { container } = render(ContentSwitcher, {
            options: [
                { label: "Grid", value: "grid", icon: ICON },
                { label: "List", value: "list", icon: ICON }
            ],
            setProps: vi.fn()
        });
        const item = container.querySelector("cds-content-switcher-item");

        expect(item.hasAttribute("icon")).toBe(true);
        expect(item.querySelector("svg")).not.toBeNull();
        expect(item.querySelector('[slot="tooltip-content"]').textContent).toBe("Grid");
    });
});
