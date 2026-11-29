import { describe, expect, it, vi } from "vitest";
import ComboBox from "../src/components/ComboBox.js";
import Dropdown from "../src/components/Dropdown.js";
import MultiSelect from "../src/components/MultiSelect.js";

// Carbon isn't loaded, so the tests stand in for it: set the host's value as
// Carbon does after a selection (item indices; comma-joined for a
// multi-select), then fire Carbon's event
function select(el, eventType, elementValue) {
    act(() => {
        el.value = elementValue;
        el.dispatchEvent(new CustomEvent(eventType, { bubbles: true, composed: true, detail: {} }));
    });
}

const items = (el, tag) =>
    [...el.querySelectorAll(`${tag}-item`)].map(item => ({
        value: item.getAttribute("value"),
        label: item.textContent,
        disabled: item.hasAttribute("disabled")
    }));

describe.each([
    ["Dropdown", Dropdown, "cds-dropdown", "Choose an option"],
    ["ComboBox", ComboBox, "cds-combo-box", "Type or choose an option"]
])("%s", (name, Component, tag, placeholder) => {
    const event = `${tag}-selected`;

    it("renders an item per option, valued by index", () => {
        const { container } = render(Component, {
            id: "city",
            options: [{ label: "New York", value: "nyc" }, { label: "Paris", value: "paris", disabled: true }, 3],
            setProps: vi.fn()
        });
        const el = container.querySelector(tag);

        expect(el.id).toBe("city");
        expect(items(el, tag)).toEqual([
            { value: "0", label: "New York", disabled: false },
            { value: "1", label: "Paris", disabled: true },
            { value: "2", label: "3", disabled: false }
        ]);
    });

    it("lists a group's options in its place (no headings)", () => {
        const { container } = render(Component, { options: ["All", { label: "Sizes", options: ["S", "M"] }], setProps: vi.fn() });

        expect(items(container.querySelector(tag), tag).map(item => item.label)).toEqual(["All", "S", "M"]);
    });

    it("maps props to Carbon's property names", () => {
        const { container } = render(Component, {
            options: ["a", "b"],
            value: "b",
            label: "Letter",
            helper_text: "Pick one",
            size: "sm",
            disabled: true,
            invalid: true,
            invalid_text: "Required",
            setProps: vi.fn()
        });

        expect(container.querySelector(tag)).toMatchObject({
            value: "1",
            titleText: "Letter",
            label: placeholder,
            helperText: "Pick one",
            size: "sm",
            disabled: true,
            invalid: true,
            invalidText: "Required"
        });
    });

    it("shows the placeholder for no value, or a value that isn't an option", () => {
        const { container, rerender } = render(Component, { options: ["a"], setProps: vi.fn() });
        const el = container.querySelector(tag);
        expect(el.value).toBe("");

        rerender({ options: ["a"], value: "zzz", setProps: vi.fn() });
        expect(el.value).toBe("");
    });

    it("reports the chosen option's own value, numbers included", () => {
        const setProps = vi.fn();
        const { container } = render(Component, { options: [10, "a,b", { label: "Two", value: 2 }], setProps });
        const el = container.querySelector(tag);

        select(el, event, "0");
        expect(setProps).toHaveBeenLastCalledWith({ value: 10 });

        select(el, event, "1");
        expect(setProps).toHaveBeenLastCalledWith({ value: "a,b" });
    });

    it("reports clearing as None", () => {
        const setProps = vi.fn();
        const { container } = render(Component, { options: ["a"], value: "a", setProps });

        select(container.querySelector(tag), event, "");
        expect(setProps).toHaveBeenLastCalledWith({ value: null });
    });

    it("takes a value and new options from callbacks, without reporting back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Component, { options: ["a", "b"], value: "a", setProps });
        const el = container.querySelector(tag);
        el.requestUpdate = vi.fn();

        // "b" moves from index 1 to 2: the element's value follows
        rerender({ options: ["new", "a", "b"], value: "b", setProps });
        expect(el.value).toBe("2");
        // and Carbon re-reads the items, for the label it shows
        expect(el.requestUpdate).toHaveBeenCalledWith("value");

        // The same value at the same index still re-reads the new items
        el.requestUpdate.mockClear();
        rerender({ options: ["new", "a", "B"], value: "B", setProps });
        expect(el.requestUpdate).toHaveBeenCalledWith("value");

        expect(setProps).not.toHaveBeenCalled();
    });

    it("finds a value given as a string or number", () => {
        const { container } = render(Component, { options: [1, 2], value: "2", setProps: vi.fn() });

        expect(container.querySelector(tag).value).toBe("1");
    });
});

describe("ComboBox", () => {
    it("reports a value Carbon clears without a select event, when the list closes", async () => {
        const setProps = vi.fn();
        const { container } = render(ComboBox, { options: ["a", "b"], value: "b", setProps });
        const el = container.querySelector("cds-combo-box");

        // The user deleted the text and the list closed: Carbon sets the
        // value while updating, then fires only the toggle event
        el.open = false;
        el.updateComplete = Promise.resolve().then(() => {
            el.value = "";
        });
        el.dispatchEvent(new CustomEvent("cds-combo-box-toggled", { bubbles: true, composed: true }));
        await act(() => el.updateComplete);

        expect(setProps).toHaveBeenCalledWith({ value: null });
    });

    it("doesn't report on closing when the value is unchanged", async () => {
        const setProps = vi.fn();
        const { container } = render(ComboBox, { options: ["a", "b"], value: "b", setProps });
        const el = container.querySelector("cds-combo-box");

        el.open = false;
        el.updateComplete = Promise.resolve();
        el.dispatchEvent(new CustomEvent("cds-combo-box-toggled", { bubbles: true, composed: true }));
        await act(() => el.updateComplete);

        expect(setProps).not.toHaveBeenCalled();
    });
});

describe("MultiSelect", () => {
    const tag = "cds-multi-select";
    const event = "cds-multi-select-selected";

    it("keeps the options in order, with Carbon's names for the props", () => {
        const { container } = render(MultiSelect, { options: ["a", "b", "c"], value: ["c", "a"], label: "Letters", setProps: vi.fn() });
        const el = container.querySelector(tag);

        expect(el.getAttribute("selection-feedback")).toBe("fixed");
        expect(el.shouldFilterItem).toBeUndefined();
        expect(el).toMatchObject({ value: "2,0", titleText: "Letters", label: "Choose options" });
    });

    it("reports the chosen values as a list, in the options' order", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(MultiSelect, { options: [1, "a,b", 3], setProps });
        const el = container.querySelector(tag);

        select(el, event, "0,1");
        expect(setProps).toHaveBeenLastCalledWith({ value: [1, "a,b"] });

        // Dash re-renders with the new value; then the user clears it
        rerender({ options: [1, "a,b", 3], value: [1, "a,b"], setProps });
        select(el, event, "");
        expect(setProps).toHaveBeenLastCalledWith({ value: [] });
    });

    it("treats no value as an empty list, and ignores values that aren't options", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(MultiSelect, { options: ["a", "b"], setProps });
        const el = container.querySelector(tag);
        expect(el.value).toBe("");

        rerender({ options: ["a", "b"], value: ["b", "zzz"], setProps });
        expect(el.value).toBe("1");

        // A single value, not in a list, still works
        rerender({ options: ["a", "b"], value: "a", setProps });
        expect(el.value).toBe("0");
        expect(setProps).not.toHaveBeenCalled();
    });

    it("doesn't report the value it was given", () => {
        const setProps = vi.fn();
        const { container } = render(MultiSelect, { options: ["a", "b"], value: ["a"], setProps });

        select(container.querySelector(tag), event, "0");
        expect(setProps).not.toHaveBeenCalled();
    });
});

describe("ComboBox filtering", () => {
    it("turns on Carbon's filtering, so non-matching options are hidden", () => {
        const { container } = render(ComboBox, { options: ["a"], setProps: vi.fn() });

        expect(container.querySelector("cds-combo-box").shouldFilterItem).toBe(true);
    });
});
