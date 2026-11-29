import { describe, expect, it, vi } from "vitest";
import Button from "../src/components/Button.js";

describe("Button", () => {
    it("renders a cds-button with its id, label, class and style", () => {
        const { container } = render(Button, {
            id: "go",
            children: "Go",
            className: "wide",
            style: { marginTop: "1rem" },
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-button");

        expect(el.id).toBe("go");
        expect(el.textContent).toBe("Go");
        expect(el.getAttribute("class")).toBe("wide");
        expect(el.style.marginTop).toBe("1rem");
    });

    it("sets kind, size and disabled as properties, with defaults", () => {
        const { container, rerender } = render(Button, { setProps: vi.fn() });
        const el = container.querySelector("cds-button");

        expect(el.kind).toBe("primary");
        expect(el.size).toBe("md");
        expect(el.disabled).toBe(false);

        rerender({ kind: "danger", size: "sm", disabled: true, setProps: vi.fn() });
        expect(el.kind).toBe("danger");
        expect(el.size).toBe("sm");
        expect(el.disabled).toBe(true);
    });

    it("counts clicks in n_clicks", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Button, { setProps });
        const el = container.querySelector("cds-button");

        act(() => el.click());
        expect(setProps).toHaveBeenLastCalledWith({ n_clicks: 1 });

        // Dash re-renders with the new count; the next click builds on it
        rerender({ n_clicks: 1, setProps });
        act(() => el.click());
        expect(setProps).toHaveBeenLastCalledWith({ n_clicks: 2 });
    });

    it("ignores clicks while disabled", () => {
        const setProps = vi.fn();
        const { container } = render(Button, { disabled: true, setProps });

        act(() => container.querySelector("cds-button").click());
        expect(setProps).not.toHaveBeenCalled();
    });

    it("stops listening when unmounted", () => {
        const setProps = vi.fn();
        const { container, unmount } = render(Button, { setProps });
        const el = container.querySelector("cds-button");

        unmount();
        el.click();
        expect(setProps).not.toHaveBeenCalled();
    });
});
