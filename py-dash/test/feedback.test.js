import React from "react";
import { describe, expect, it, vi } from "vitest";
import Button from "../src/components/Button.js";
import InlineNotification from "../src/components/InlineNotification.js";
import Modal from "../src/components/Modal.js";
import Notifications, { applyToasts } from "../src/components/Notifications.js";
import Popover from "../src/components/Popover.js";
import ProgressBar from "../src/components/ProgressBar.js";
import ProgressIndicator from "../src/components/ProgressIndicator.js";

const h = React.createElement;

// Carbon isn't loaded: the tests stand in for it, setting what it would and
// firing its events
const fire = (el, type, detail) =>
    act(() => {
        el.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));
    });

describe("Modal", () => {
    it("renders Carbon's header, body and footer, and sets its properties", () => {
        const { container } = render(Modal, {
            id: "confirm",
            title: "Delete file?",
            label: "report.csv",
            children: h("p", null, "This can't be undone."),
            footer: h(Button, { close_modal: true }, "Cancel"),
            size: "sm",
            easy_close: false,
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-modal#confirm");

        expect(el).toMatchObject({ open: false, size: "sm", preventCloseOnClickOutside: true });
        expect(el.querySelector("cds-modal-header > cds-modal-close-button")).not.toBeNull();
        expect(el.querySelector("cds-modal-label").textContent).toBe("report.csv");
        expect(el.querySelector("cds-modal-heading").textContent).toBe("Delete file?");
        expect(el.querySelector("cds-modal-body").textContent).toBe("This can't be undone.");
        expect(el.querySelector("cds-modal-footer > cds-button").hasAttribute("data-modal-close")).toBe(true);
        expect(el.hasAttribute("aria-label")).toBe(false);
    });

    it("opens from a callback, and reports the user closing it", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Modal, { title: "Hi", setProps });
        const el = container.querySelector("cds-modal");

        rerender({ title: "Hi", open: true, setProps });
        expect(el.open).toBe(true);
        expect(setProps).not.toHaveBeenCalled();

        // As Carbon does when the user closes it
        el.open = false;
        fire(el, "cds-modal-closed");
        expect(setProps).toHaveBeenCalledWith({ open: false });
    });

    it("has no footer without one, and an accessible name without a title", () => {
        const { container } = render(Modal, { children: "Body", setProps: vi.fn() });
        const el = container.querySelector("cds-modal");

        expect(el.querySelector("cds-modal-footer")).toBeNull();
        expect(el.getAttribute("aria-label")).toBe("Dialog");
    });
});

describe("Button close_modal", () => {
    it("marks the button for Carbon to close its modal only when set", () => {
        const plain = render(Button, { children: "Save", setProps: vi.fn() });
        expect(plain.container.querySelector("cds-button").hasAttribute("data-modal-close")).toBe(false);
    });
});

describe("InlineNotification", () => {
    it("renders the title and subtitle in Carbon's slots, with its properties", () => {
        const { container } = render(InlineNotification, {
            id: "saved",
            title: "Saved",
            subtitle: "3 rows",
            kind: "success",
            close_button: false,
            low_contrast: true,
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-inline-notification#saved");

        expect(el).toMatchObject({ kind: "success", hideCloseButton: true, lowContrast: true, open: true });
        expect([...el.children].map(span => [span.getAttribute("slot"), span.textContent])).toEqual([
            ["title", "Saved"],
            ["subtitle", "3 rows"]
        ]);
    });

    it("reports being closed, and shows again from a callback", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(InlineNotification, { title: "Hi", setProps });
        const el = container.querySelector("cds-inline-notification");

        el.open = false;
        fire(el, "cds-notification-closed");
        expect(setProps).toHaveBeenCalledWith({ open: false });

        rerender({ title: "Hi", open: false, setProps });
        rerender({ title: "Hi", open: true, setProps });
        expect(el.open).toBe(true);
    });
});

describe("Notifications", () => {
    const toasts = container => [...container.querySelectorAll(".carbonite-toast-stack > cds-toast-notification")];

    it("applies toasts and removals by id", () => {
        let list = applyToasts([], { id: "a", title: "A" });
        list = applyToasts(list, [{ id: "b", title: "B" }, { title: "No id" }]);
        expect(list.map(t => t.id)).toEqual(["a", "b", expect.stringMatching(/^toast-/)]);

        list = applyToasts(list, { id: "a", title: "A again" });
        expect(list.map(t => t.title)).toEqual(["A again", "B", "No id"]);

        list = applyToasts(list, { id: "b", action: "remove" });
        expect(list.map(t => t.id)).toEqual(["a", expect.stringMatching(/^toast-/)]);
    });

    it("stacks each toast sent, with Carbon's properties, and removes it once closed", () => {
        const first = { id: "saved", title: "Saved", subtitle: "3 rows", caption: "Just now", kind: "success", duration: 2 };
        const { container, rerender } = render(Notifications, { id: "toasts", toast: first });

        const [toast] = toasts(container);
        expect(toast).toMatchObject({ kind: "success", timeout: 2000, hideCloseButton: false, lowContrast: false });
        expect([...toast.children].map(span => span.getAttribute("slot"))).toEqual(["title", "subtitle", "caption"]);

        // The same toast again from a callback (Dash gives a new object)
        rerender({ id: "toasts", toast: { id: "other", title: "Other", duration: null } });
        expect(toasts(container)).toHaveLength(2);
        expect(toasts(container)[1].timeout).toBeNull();

        // As Carbon does when it times out or the user closes it
        fire(toasts(container)[0], "cds-notification-closed");
        expect(toasts(container).map(t => t.dataset.toastId)).toEqual(["other"]);
    });

    it("removes a toast from a callback", () => {
        const { container, rerender } = render(Notifications, { toast: { id: "busy", title: "Working" } });
        rerender({ toast: { id: "busy", action: "remove" } });
        expect(toasts(container)).toHaveLength(0);
    });
});

describe("ProgressBar", () => {
    it("sets Carbon's properties, and is indeterminate without a value", () => {
        const { container, rerender } = render(ProgressBar, { id: "p", value: 30, label: "Loading", helper_text: "3 of 10", size: "small" });
        const el = container.querySelector("cds-progress-bar#p");
        expect(el).toMatchObject({ value: 30, max: 100, label: "Loading", helperText: "3 of 10", status: "active", type: "default", size: "small" });

        rerender({ id: "p", value: null, label: "Loading" });
        expect([el.value, el.hasAttribute("value")]).toEqual([null, false]);

        rerender({ id: "p", value: 100, status: "finished", label: "Done" });
        expect(el).toMatchObject({ value: 100, status: "finished", label: "Done" });
    });
});

describe("ProgressIndicator", () => {
    const STEPS = ["Account", { label: "Details", secondary_label: "Optional" }, { label: "Review", invalid: true, disabled: true }];

    it("renders the steps, and the current one", () => {
        const { container } = render(ProgressIndicator, { id: "steps", steps: STEPS, current: 1, vertical: true, setProps: vi.fn() });
        const el = container.querySelector("cds-progress-indicator#steps");

        expect(el).toMatchObject({ currentIndex: 1, vertical: true, spaceEqually: false });
        expect(el.hasAttribute("data-clickable")).toBe(false);
        expect(
            [...el.children].map(step => [step.getAttribute("label"), step.getAttribute("secondary-label"), step.hasAttribute("invalid")])
        ).toEqual([
            ["Account", null, false],
            ["Details", "Optional", false],
            ["Review", null, true]
        ]);
    });

    it("moves from a callback, and reports clicked steps when clickable", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(ProgressIndicator, { steps: STEPS, current: 0, clickable: true, setProps });
        const el = container.querySelector("cds-progress-indicator");
        expect(el.hasAttribute("data-clickable")).toBe(true);

        rerender({ steps: STEPS, current: 2, clickable: true, setProps });
        expect(el.currentIndex).toBe(2);
        expect(setProps).not.toHaveBeenCalled();

        // Carbon calls onChange when a step is clicked
        act(() => el.onChange({ detail: { index: 1 } }));
        expect(setProps).toHaveBeenCalledWith({ current: 1 });
    });
});

describe("Popover", () => {
    it("renders the trigger and content as srcjs/popover.js expects, with Carbon's properties", () => {
        const { container } = render(Popover, {
            id: "help",
            trigger: h("button", null, "?"),
            children: "Some help",
            align: "right",
            caret: false,
            high_contrast: true,
            className: "wide",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-popover#help");

        expect(el.getAttribute("class")).toBe("carbonite-popover wide");
        expect(el).toMatchObject({ align: "right", caret: false, highContrast: true, dropShadow: true, open: false });
        expect(el.dataset.caret).toBe("false");
        expect(el.querySelector(":scope > .carbonite-popover__trigger > button").textContent).toBe("?");
        expect(el.querySelector(':scope > cds-popover-content[slot="content"] > .carbonite-popover__body').textContent).toBe("Some help");
    });

    it("opens from a callback, and reports the trigger toggling it and Carbon closing it", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(Popover, { trigger: h("button", null, "?"), children: "Help", setProps });
        const el = container.querySelector("cds-popover");

        rerender({ trigger: h("button", null, "?"), children: "Help", open: true, setProps });
        expect(el.open).toBe(true);
        expect(setProps).not.toHaveBeenCalled();

        el.open = false;
        fire(el, "cds-popover-closed");
        expect(setProps).toHaveBeenCalledWith({ open: false });
    });
});
