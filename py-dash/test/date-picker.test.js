import { describe, expect, it, vi } from "vitest";
import DatePicker from "../src/components/DatePicker.js";
import DateRangePicker from "../src/components/DateRangePicker.js";

// Carbon isn't loaded: the tests stand in for it, setting the value Flatpickr
// would and firing its event
const pick = (el, value) =>
    act(() => {
        el.value = value;
        const selectedDates = value.split("/").filter(Boolean).map(date => new Date(date));
        el.dispatchEvent(new CustomEvent("cds-date-picker-changed", { bubbles: true, composed: true, detail: { selectedDates } }));
    });

describe("DatePicker", () => {
    it("renders a single input, with Carbon's properties and limits", () => {
        const { container } = render(DatePicker, {
            id: "due",
            date: "2026-12-01",
            label: "Due",
            min_date_allowed: "2026-11-01T00:00:00",
            date_format: "d/m/Y",
            placeholder: "dd/mm/yyyy",
            size: "sm",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-date-picker#due");
        const input = el.querySelector("cds-date-picker-input");

        expect(el).toMatchObject({ value: "2026-12-01", minDate: "2026-11-01", maxDate: "", dateFormat: "d/m/Y", disabled: false });
        expect([input.getAttribute("kind"), input.getAttribute("label-text"), input.getAttribute("placeholder"), input.getAttribute("size")]).toEqual([
            "single",
            "Due",
            "dd/mm/yyyy",
            "sm"
        ]);
    });

    it("reports the picked date as `date`", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DatePicker, { setProps });
        const el = container.querySelector("cds-date-picker");

        pick(el, "2026-03-04");
        expect(setProps).toHaveBeenCalledWith({ date: "2026-03-04" });
        // As Dash does
        rerender({ date: "2026-03-04", setProps });

        pick(el, "");
        expect(setProps).toHaveBeenLastCalledWith({ date: null });
    });

    it("follows dates from callbacks (datetimes cut to the date) without reporting them back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DatePicker, { date: "2026-01-01", setProps });
        const el = container.querySelector("cds-date-picker");

        rerender({ date: "2026-05-06T12:30:00", setProps });
        expect(el.value).toBe("2026-05-06");
        rerender({ date: null, setProps });
        expect(el.value).toBe("");
        expect(setProps).not.toHaveBeenCalled();
    });

    it("sets new limits before a new date", () => {
        const order = [];
        const { container, rerender } = render(DatePicker, { date: "2026-01-10", max_date_allowed: "2026-01-31", setProps: vi.fn() });
        const el = container.querySelector("cds-date-picker");
        let maxDate = el.maxDate;
        let value = el.value;
        Object.defineProperty(el, "maxDate", { get: () => maxDate, set: v => (order.push("maxDate"), (maxDate = v)) });
        Object.defineProperty(el, "value", { get: () => value, set: v => (order.push("value"), (value = v)) });

        rerender({ date: "2026-06-01", max_date_allowed: "2026-12-31", setProps: vi.fn() });
        expect(order).toEqual(["maxDate", "value"]);
    });
});

describe("DateRangePicker", () => {
    it("renders Carbon's from and to inputs, with their labels", () => {
        const { container } = render(DateRangePicker, { start_date: "2026-01-01", end_date: "2026-01-31", label_end: "Until", setProps: vi.fn() });
        const el = container.querySelector("cds-date-picker");

        expect(el.value).toBe("2026-01-01/2026-01-31");
        expect([...el.querySelectorAll("cds-date-picker-input")].map(input => [input.getAttribute("kind"), input.getAttribute("label-text")])).toEqual([
            ["from", "Start date"],
            ["to", "Until"]
        ]);
    });

    it("reports start_date and end_date once both are picked, and clearing", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DateRangePicker, { setProps });
        const el = container.querySelector("cds-date-picker");

        pick(el, "2026-02-01");
        expect(setProps).not.toHaveBeenCalled();

        pick(el, "2026-02-01/2026-02-14");
        expect(setProps).toHaveBeenCalledWith({ start_date: "2026-02-01", end_date: "2026-02-14" });
        rerender({ start_date: "2026-02-01", end_date: "2026-02-14", setProps });

        pick(el, "");
        expect(setProps).toHaveBeenLastCalledWith({ start_date: null, end_date: null });
    });

    it("follows dates from callbacks without reporting them back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DateRangePicker, { start_date: "2026-01-01", end_date: "2026-01-31", setProps });
        const el = container.querySelector("cds-date-picker");

        rerender({ start_date: "2026-03-01", end_date: "2026-03-31", setProps });
        expect(el.value).toBe("2026-03-01/2026-03-31");
        rerender({ start_date: null, end_date: null, setProps });
        expect(el.value).toBe("");
        expect(setProps).not.toHaveBeenCalled();
    });
});
