// The hooks every wrapper uses (src/element.js), tested once here with a
// stand-in controller. Each component's own tests cover what's particular to
// it: its props' Carbon names and its values' rules.
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { useController, useEvent, useProperties } from "../src/element.js";

const h = React.createElement;

// A controller whose element's `current` is its value, recording writes;
// `change(el, value)` is the user changing it
function fakeController() {
    const listeners = new Set();
    return {
        writes: [],
        refreshes: 0,
        read: el => el.current ?? null,
        write(el, value) {
            this.writes.push(value);
            el.current = value;
        },
        refresh() {
            this.refreshes++;
        },
        subscribe(el, onChange) {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
        change(el, value) {
            el.current = value;
            listeners.forEach(onChange => onChange());
        }
    };
}

function Input({ controller, value, values, empty, prop, toProps, setProps }) {
    const ref = React.useRef(null);
    useController(ref, controller, { value, setProps, values, empty, prop, toProps });
    return h("x-input", { ref });
}

describe("useProperties", () => {
    function Element(props) {
        const ref = React.useRef(null);
        useProperties(ref, props);
        return h("x-element", { ref });
    }

    it("sets defined properties, leaving undefined ones to Carbon", () => {
        const { container } = render(Element, { labelText: "Name", helperText: undefined });
        const el = container.querySelector("x-element");

        expect(el.labelText).toBe("Name");
        expect("helperText" in el).toBe(false);
    });

    it("assigns only changed values", () => {
        const { container, rerender } = render(Element, { value: "a" });
        const el = container.querySelector("x-element");
        let assigned = 0;
        let value = el.value;
        Object.defineProperty(el, "value", { get: () => value, set: v => { assigned++; value = v; } });

        rerender({ value: "a" });
        expect(assigned).toBe(0);
        rerender({ value: "b" });
        expect([assigned, el.value]).toEqual([1, "b"]);
    });
});

describe("useEvent", () => {
    function Listener({ type, onEvent }) {
        const ref = React.useRef(null);
        useEvent(ref, type, onEvent);
        return h("x-element", { ref });
    }

    it("calls the latest handler, and no listener without a type", () => {
        const first = vi.fn();
        const second = vi.fn();
        const { container, rerender } = render(Listener, { type: "x-event", onEvent: first });
        const el = container.querySelector("x-element");

        rerender({ type: "x-event", onEvent: second });
        el.dispatchEvent(new CustomEvent("x-event"));
        expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 1]);

        rerender({ type: undefined, onEvent: second });
        el.dispatchEvent(new CustomEvent("x-event"));
        expect(second).toHaveBeenCalledTimes(1);
    });
});

describe("useController", () => {
    it("writes Dash's value on mount, `empty` for None, whatever the element shows", () => {
        const controller = fakeController();
        render(Input, { controller, value: null, empty: [], setProps: vi.fn() });

        expect(controller.writes).toEqual([[]]);
    });

    it("reports the user's changes, as `prop` or through `toProps`", () => {
        const controller = fakeController();
        const setProps = vi.fn();
        const { container } = render(Input, { controller, value: "a", setProps });
        const el = container.querySelector("x-input");

        act(() => controller.change(el, "b"));
        expect(setProps).toHaveBeenLastCalledWith({ value: "b" });

        const other = fakeController();
        const report = vi.fn();
        const second = render(Input, { controller: other, value: null, prop: "open", setProps: report });
        act(() => other.change(second.container.querySelector("x-input"), true));
        expect(report).toHaveBeenLastCalledWith({ open: true });

        const range = fakeController();
        const reportRange = vi.fn();
        const third = render(Input, {
            controller: range,
            value: null,
            toProps: ([start, end]) => ({ start_date: start, end_date: end }),
            setProps: reportRange
        });
        act(() => range.change(third.container.querySelector("x-input"), ["2026-01-01", "2026-01-31"]));
        expect(reportRange).toHaveBeenLastCalledWith({ start_date: "2026-01-01", end_date: "2026-01-31" });
    });

    it("doesn't report back a value from a callback, or a change to the value it has", () => {
        const controller = fakeController();
        const setProps = vi.fn();
        const { container, rerender } = render(Input, { controller, value: "a", setProps });
        const el = container.querySelector("x-input");

        rerender({ controller, value: "b", setProps });
        expect(controller.writes).toEqual(["a", "b"]);

        // Carbon announcing the value it was just given
        act(() => controller.change(el, "b"));
        expect(setProps).not.toHaveBeenCalled();
    });

    it("leaves the element alone when Dash re-renders with the value it shows (e.g. text being typed)", () => {
        const controller = fakeController();
        const setProps = vi.fn();
        const { container, rerender } = render(Input, { controller, value: "", setProps });
        const el = container.querySelector("x-input");

        act(() => controller.change(el, "Ad"));
        rerender({ controller, value: "Ad", setProps });

        expect(controller.writes).toEqual([""]);
    });

    it("puts new options' values on the element before writing, then has Carbon re-read its items", () => {
        const controller = fakeController();
        const values = [2024, 2025];
        const { container, rerender } = render(Input, { controller, value: 2025, values, setProps: vi.fn() });
        const el = container.querySelector("x-input");

        expect(el._carboniteValues).toEqual([2024, 2025]);
        expect(controller.refreshes).toBe(1);

        // The same options: nothing to re-read
        rerender({ controller, value: 2025, values, setProps: vi.fn() });
        expect(controller.refreshes).toBe(1);

        rerender({ controller, value: 2025, values: [2025, 2026], setProps: vi.fn() });
        expect([el._carboniteValues, controller.refreshes]).toEqual([[2025, 2026], 2]);
    });
});
