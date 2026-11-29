import { describe, expect, it, vi } from "vitest";
import TextInput from "../src/components/TextInput.js";

// What Carbon does as the user types: update the host's value, then the
// inner <input>'s composed `input` event reaches the host
function type(el, text) {
    act(() => {
        el.value = text;
        el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    });
}

describe("TextInput", () => {
    it("renders a cds-text-input with its id, class and style", () => {
        const { container } = render(TextInput, {
            id: "name",
            className: "narrow",
            style: { width: "10rem" },
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-text-input");

        expect(el.id).toBe("name");
        expect(el.getAttribute("class")).toBe("narrow");
        expect(el.style.width).toBe("10rem");
    });

    it("maps props to Carbon's property names", () => {
        const { container } = render(TextInput, {
            value: "Ada",
            label: "Name",
            placeholder: "Your name",
            helper_text: "As on your passport",
            size: "lg",
            disabled: true,
            invalid: true,
            invalid_text: "Required",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-text-input");

        expect(el).toMatchObject({
            value: "Ada",
            label: "Name",
            placeholder: "Your name",
            helperText: "As on your passport",
            size: "lg",
            disabled: true,
            invalid: true,
            invalidText: "Required"
        });
    });

    it("leaves unset props to Carbon", () => {
        const { container } = render(TextInput, { setProps: vi.fn() });
        const el = container.querySelector("cds-text-input");

        expect(el.value).toBe("");
        expect("label" in el).toBe(false);
        expect("helperText" in el).toBe(false);
    });

    it("reports the value as the user types", () => {
        const setProps = vi.fn();
        const { container } = render(TextInput, { setProps });

        type(container.querySelector("cds-text-input"), "Ad");
        expect(setProps).toHaveBeenLastCalledWith({ value: "Ad" });
    });

    it("takes a new value from a callback without reporting it back", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(TextInput, { value: "Ada", setProps });
        const el = container.querySelector("cds-text-input");

        rerender({ value: "", setProps });
        expect(el.value).toBe("");
        expect(setProps).not.toHaveBeenCalled();
    });

    it("keeps typed text when Dash re-renders with that same value", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(TextInput, { value: "", setProps });
        const el = container.querySelector("cds-text-input");

        // A value accessor, like Carbon's, that counts assignments
        let current = el.value;
        let assignments = 0;
        Object.defineProperty(el, "value", {
            get: () => current,
            set: value => {
                current = value;
                assignments += 1;
            }
        });

        type(el, "Ada");
        assignments = 0;
        rerender({ value: "Ada", setProps });
        expect(assignments).toBe(0);
        expect(el.value).toBe("Ada");
    });
});
