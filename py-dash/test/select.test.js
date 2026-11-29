import { describe, expect, it, vi } from "vitest";
import Select from "../src/components/Select.js";
import { flattenOptions, normalizeOptions } from "../../srcjs/controllers/options.js";

// What Carbon does when the user picks an option: set the host's value, then
// fire cds-select-selected with the native select's (string) value
function choose(el, value) {
    act(() => {
        el.value = value;
        el.dispatchEvent(new CustomEvent("cds-select-selected", { bubbles: true, composed: true, detail: { value } }));
    });
}

const items = el =>
    [...el.querySelectorAll("cds-select-item")].map(item => ({
        value: item.getAttribute("value"),
        label: item.textContent,
        disabled: item.hasAttribute("disabled"),
        selected: item.hasAttribute("selected")
    }));

describe("normalizeOptions", () => {
    it("takes a list of strings or numbers", () => {
        expect(normalizeOptions(["a", 2])).toEqual([
            { label: "a", value: "a", disabled: false },
            { label: "2", value: 2, disabled: false }
        ]);
    });

    it("takes a {value: label} dict, in order", () => {
        expect(normalizeOptions({ nyc: "New York", sf: "San Francisco" })).toEqual([
            { label: "New York", value: "nyc", disabled: false },
            { label: "San Francisco", value: "sf", disabled: false }
        ]);
    });

    it("takes dicts, labelled by value when there's no label", () => {
        expect(normalizeOptions([{ label: "One", value: 1, disabled: true }, { value: "two" }])).toEqual([
            { label: "One", value: 1, disabled: true },
            { label: "two", value: "two", disabled: false }
        ]);
    });

    it("takes groups, and flattens them", () => {
        const options = normalizeOptions(["all", { label: "Sizes", options: ["S", { label: "Medium", value: "M" }] }]);

        expect(options).toEqual([
            { label: "all", value: "all", disabled: false },
            {
                label: "Sizes",
                options: [
                    { label: "S", value: "S", disabled: false },
                    { label: "Medium", value: "M", disabled: false }
                ]
            }
        ]);
        expect(flattenOptions(options).map(option => option.value)).toEqual(["all", "S", "M"]);
    });

    it("treats no options as none", () => {
        expect(normalizeOptions(null)).toEqual([]);
        expect(normalizeOptions(undefined)).toEqual([]);
    });
});

describe("Select", () => {
    it("renders a cds-select-item per option, marking the selected one", () => {
        const { container } = render(Select, {
            id: "city",
            options: [{ label: "New York", value: "nyc" }, { label: "Paris", value: "paris", disabled: true }, "Rome"],
            value: "nyc",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-select");

        expect(el.id).toBe("city");
        expect(items(el)).toEqual([
            { value: "0", label: "New York", disabled: false, selected: true },
            { value: "1", label: "Paris", disabled: true, selected: false },
            { value: "2", label: "Rome", disabled: false, selected: false }
        ]);
    });

    it("renders groups as cds-select-item-group", () => {
        const { container } = render(Select, {
            options: ["All", { label: "Sizes", options: ["S", "M"] }],
            setProps: vi.fn()
        });
        const group = container.querySelector("cds-select-item-group");

        expect(group.getAttribute("label")).toBe("Sizes");
        // Valued by index, across groups (see srcjs/controllers/options.js)
        expect([...group.children].map(item => item.getAttribute("value"))).toEqual(["1", "2"]);
        expect(container.querySelector("cds-select > cds-select-item").getAttribute("value")).toBe("0");
    });

    it("maps props to Carbon's property names, with a placeholder by default", () => {
        const { container } = render(Select, {
            options: ["a"],
            label: "Letter",
            helper_text: "Pick one",
            size: "sm",
            disabled: true,
            invalid: true,
            invalid_text: "Required",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-select");

        expect(el).toMatchObject({
            value: "",
            labelText: "Letter",
            placeholder: "Choose an option",
            helperText: "Pick one",
            size: "sm",
            disabled: true,
            invalid: true,
            invalidText: "Required"
        });
    });

    it("reports the chosen option's value, keeping numbers numeric", () => {
        const setProps = vi.fn();
        const { container } = render(Select, { options: [1, 2, { label: "Three", value: "3" }], setProps });
        const el = container.querySelector("cds-select");

        // The native select's values are the items' indices
        choose(el, "1");
        expect(setProps).toHaveBeenLastCalledWith({ value: 2 });

        choose(el, "2");
        expect(setProps).toHaveBeenLastCalledWith({ value: "3" });
    });

    it("finds values inside groups", () => {
        const setProps = vi.fn();
        const { container } = render(Select, { options: [{ label: "Years", options: [2024, 2025] }], setProps });

        choose(container.querySelector("cds-select"), "1");
        expect(setProps).toHaveBeenLastCalledWith({ value: 2025 });
    });

    it("takes a value and new options from callbacks without reporting them back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Select, { options: ["a", "b"], value: "a", setProps });
        const el = container.querySelector("cds-select");

        rerender({ options: ["a", "b", "c"], value: "c", setProps });
        expect(el.value).toBe("2");
        expect(items(el).map(item => item.selected)).toEqual([false, false, true]);

        rerender({ options: ["a", "b", "c"], value: null, setProps });
        expect(el.value).toBe("");
        expect(setProps).not.toHaveBeenCalled();
    });
});
