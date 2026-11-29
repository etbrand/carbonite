import { describe, expect, it, vi } from "vitest";
import CheckboxGroup from "../src/components/CheckboxGroup.js";
import NumberInput from "../src/components/NumberInput.js";
import PasswordInput from "../src/components/PasswordInput.js";
import RadioGroup from "../src/components/RadioGroup.js";
import TextArea from "../src/components/TextArea.js";
import Toggle from "../src/components/Toggle.js";

// Carbon isn't loaded: the tests stand in for it, firing its events the way
// it does after a user acts
const fire = (el, type, detail) =>
    act(() => {
        el.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
    });

describe("CheckboxGroup", () => {
    const boxes = el => [...el.querySelectorAll("cds-checkbox")];

    it("renders a checkbox per option, valued by index, with Carbon's names", () => {
        const { container } = render(CheckboxGroup, {
            id: "toppings",
            options: [{ label: "Cheese", value: "cheese" }, { label: "Ham", value: "ham", disabled: true }, 3],
            label: "Toppings",
            helper_text: "Any",
            orientation: "horizontal",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-checkbox-group#toppings");

        expect(el).toMatchObject({ legendText: "Toppings", helperText: "Any", orientation: "horizontal", disabled: false });
        expect(boxes(el).map(b => [b.getAttribute("value"), b.getAttribute("label-text"), b.hasAttribute("disabled")])).toEqual([
            ["0", "Cheese", false],
            ["1", "Ham", true],
            ["2", "3", false]
        ]);
    });

    it("checks the boxes for `value`, and follows new values", () => {
        const { container, rerender } = render(CheckboxGroup, { options: ["a", "b", "c"], value: ["c", "a"], setProps: vi.fn() });
        const el = container.querySelector("cds-checkbox-group");
        expect(boxes(el).map(b => b.checked)).toEqual([true, false, true]);

        rerender({ options: ["a", "b", "c"], value: ["b"], setProps: vi.fn() });
        expect(boxes(el).map(b => b.checked)).toEqual([false, true, false]);
    });

    it("reports the checked values, in the options' order", () => {
        const setProps = vi.fn();
        const { container } = render(CheckboxGroup, { options: [1, "a,b", 3], value: [], setProps });
        const [one, ab, three] = boxes(container.querySelector("cds-checkbox-group"));

        three.checked = true;
        fire(three, "cds-checkbox-changed", { checked: true });
        expect(setProps).toHaveBeenLastCalledWith({ value: [3] });

        one.checked = true;
        ab.checked = true;
        fire(one, "cds-checkbox-changed", { checked: true });
        expect(setProps).toHaveBeenLastCalledWith({ value: [1, "a,b", 3] });
    });

    it("treats no value as none checked", () => {
        const { container } = render(CheckboxGroup, { options: ["a"], value: null, setProps: vi.fn() });

        expect(boxes(container.querySelector("cds-checkbox-group"))[0].checked).toBe(false);
    });
});

describe("RadioGroup", () => {
    it("renders a radio button per option, valued by index, sharing a name", () => {
        const { container } = render(RadioGroup, {
            id: "size",
            options: ["S", { label: "Medium", value: "M", disabled: true }],
            label: "Size",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-radio-button-group#size");
        const buttons = [...el.querySelectorAll("cds-radio-button")];

        expect(buttons.map(b => [b.getAttribute("value"), b.getAttribute("label-text"), b.hasAttribute("disabled")])).toEqual([
            ["0", "S", false],
            ["1", "Medium", true]
        ]);
        expect(el.name).toMatch(/^size-/);
        expect(el).toMatchObject({ legendText: "Size", orientation: "vertical", value: "" });
    });

    it("gives each group its own name", () => {
        const a = render(RadioGroup, { options: ["x"], setProps: vi.fn() });
        const b = render(RadioGroup, { options: ["x"], setProps: vi.fn() });

        expect(a.container.querySelector("cds-radio-button-group").name).not.toBe(
            b.container.querySelector("cds-radio-button-group").name
        );
    });

    it("sets the group's value to the chosen option's index", () => {
        const { container, rerender } = render(RadioGroup, { options: [10, 20], value: 20, setProps: vi.fn() });
        const el = container.querySelector("cds-radio-button-group");
        expect(el.value).toBe("1");

        rerender({ options: [10, 20], value: null, setProps: vi.fn() });
        expect(el.value).toBe("");
    });

    it("reports the chosen option's own value", () => {
        const setProps = vi.fn();
        const { container } = render(RadioGroup, { options: [10, "a,b"], setProps });
        const [ten, ab] = container.querySelectorAll("cds-radio-button");

        // What Carbon does when the user picks: check the button, which fires
        // its change event
        ten.checked = true;
        fire(ten, "cds-radio-button-changed", { checked: true });
        expect(setProps).toHaveBeenLastCalledWith({ value: 10 });

        ten.checked = false;
        ab.checked = true;
        fire(ab, "cds-radio-button-changed", { checked: true });
        expect(setProps).toHaveBeenLastCalledWith({ value: "a,b" });
    });

    it("re-checks its buttons when the options change", () => {
        const { container, rerender } = render(RadioGroup, { options: ["a", "b"], value: "b", setProps: vi.fn() });
        const el = container.querySelector("cds-radio-button-group");
        el.requestUpdate = vi.fn();

        rerender({ options: ["a", "b", "c"], value: "b", setProps: vi.fn() });
        expect(el.requestUpdate).toHaveBeenCalledWith("value");
    });
});

describe("Toggle", () => {
    it("maps props to Carbon's names, with Carbon's default size as none", () => {
        const { container, rerender } = render(Toggle, { label: "Alerts", setProps: vi.fn() });
        const el = container.querySelector("cds-toggle");

        expect(el).toMatchObject({ toggled: false, labelText: "Alerts", labelA: "On", labelB: "Off", size: "" });

        rerender({ value: true, size: "sm", on_label: "Yes", off_label: "No", setProps: vi.fn() });
        expect(el).toMatchObject({ toggled: true, size: "sm", labelA: "Yes", labelB: "No" });
    });

    it("reports switching", () => {
        const setProps = vi.fn();
        const { container } = render(Toggle, { value: false, setProps });
        const el = container.querySelector("cds-toggle");

        el.toggled = true;
        fire(el, "cds-toggle-changed", { checked: true });
        expect(setProps).toHaveBeenLastCalledWith({ value: true });
    });
});

describe("NumberInput", () => {
    it("maps props to Carbon's names, with no limits by default", () => {
        const { container } = render(NumberInput, { value: 3, label: "Count", helper_text: "Help", setProps: vi.fn() });

        expect(container.querySelector("cds-number-input")).toMatchObject({
            value: "3",
            min: "",
            max: "",
            step: "1",
            label: "Count",
            helperText: "Help",
            allowEmpty: true
        });
    });

    it("sets limits and step", () => {
        const { container } = render(NumberInput, { min: 0, max: 10, step: 0.5, setProps: vi.fn() });

        expect(container.querySelector("cds-number-input")).toMatchObject({ min: "0", max: "10", step: "0.5" });
    });

    it("reports the typed number once Carbon has stored it", async () => {
        const setProps = vi.fn();
        const { container } = render(NumberInput, { value: 1, setProps });
        const el = container.querySelector("cds-number-input");

        // While typing, Carbon fires the event, then stores the new value
        fire(el, "cds-number-input", { value: "15", direction: "up" });
        el.value = "15";
        await act(() => Promise.resolve());
        expect(setProps).toHaveBeenLastCalledWith({ value: 15 });

        fire(el, "cds-number-input", { value: "", direction: "down" });
        el.value = "";
        await act(() => Promise.resolve());
        expect(setProps).toHaveBeenLastCalledWith({ value: null });
    });

    it("doesn't rewrite the text when Dash re-renders with the number being typed", () => {
        const { container, rerender } = render(NumberInput, { value: null, setProps: vi.fn() });
        const el = container.querySelector("cds-number-input");

        // The user is typing "1.5" and has got to "1."
        el.value = "1.";
        rerender({ value: 1, setProps: vi.fn() });
        expect(el.value).toBe("1.");

        // A different number from a callback does replace it
        rerender({ value: 7, setProps: vi.fn() });
        expect(el.value).toBe("7");
    });
});

describe.each([
    ["TextArea", TextArea, "cds-textarea"],
    ["PasswordInput", PasswordInput, "cds-password-input"]
])("%s", (name, Component, tag) => {
    it("reports the value as the user types", () => {
        const setProps = vi.fn();
        const { container } = render(Component, { setProps });
        const el = container.querySelector(tag);

        act(() => {
            el.value = "hello";
            el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
        });
        expect(setProps).toHaveBeenLastCalledWith({ value: "hello" });
    });

    it("takes a value from callbacks, None as empty", () => {
        const { container, rerender } = render(Component, { value: "abc", setProps: vi.fn() });
        const el = container.querySelector(tag);
        expect(el.value).toBe("abc");

        rerender({ value: null, setProps: vi.fn() });
        expect(el.value).toBe("");
    });
});

describe("TextArea counter", () => {
    it("shows Carbon's counter only with max_count", () => {
        const plain = render(TextArea, { setProps: vi.fn() });
        expect(plain.container.querySelector("cds-textarea")).toMatchObject({ enableCounter: false, rows: 4 });

        const counted = render(TextArea, { max_count: 200, count_by: "word", rows: 6, setProps: vi.fn() });
        expect(counted.container.querySelector("cds-textarea")).toMatchObject({
            enableCounter: true,
            maxCount: 200,
            counterMode: "word",
            rows: 6
        });
    });
});

describe("PasswordInput labels", () => {
    it("passes the show/hide labels and autocomplete hint", () => {
        const { container } = render(PasswordInput, { autocomplete: "new-password", setProps: vi.fn() });

        expect(container.querySelector("cds-password-input")).toMatchObject({
            showPasswordLabel: "Show password",
            hidePasswordLabel: "Hide password",
            autocomplete: "new-password"
        });
    });
});
