import React from "react";
import PropTypes from "prop-types";
import { notification } from "../../../srcjs/controllers/feedback.js";

const { createElement: h, useLayoutEffect, useRef, useState } = React;

let counter = 0;

// Apply a `toast` value (a toast, a removal, or a list of them) to the list
// of toasts showing. A toast with the id of one showing replaces it.
export function applyToasts(current, value) {
    let next = current;
    for (const entry of [].concat(value ?? [])) {
        if (!entry || typeof entry !== "object") continue;

        if (entry.action === "remove") {
            next = next.filter(toast => toast.id !== entry.id);
            continue;
        }

        counter += 1;
        // A new key each time, so a replaced toast starts again (its timer
        // too)
        const toast = { ...entry, id: entry.id ?? `toast-${counter}`, key: counter };
        const index = next.findIndex(shown => shown.id === toast.id);
        next = index < 0 ? [...next, toast] : next.map((shown, i) => (i === index ? toast : shown));
    }
    return next;
}

// One toast; reports when it closes (its close button, or its timeout)
function Toast({ toast, onClosed }) {
    const ref = useRef(null);
    const { title, subtitle, caption, kind = "info", duration = 5, close_button = true, low_contrast = false } = toast;

    useLayoutEffect(() => {
        const el = ref.current;
        el.kind = kind;
        el.hideCloseButton = !close_button;
        el.lowContrast = low_contrast;
        // Carbon's timeout is in milliseconds; none: it stays until closed
        el.timeout = duration == null ? null : Math.round(duration * 1000);
    }, [kind, close_button, low_contrast, duration]);

    // The shared controller in srcjs/controllers/feedback.js
    useLayoutEffect(() => notification.subscribe(ref.current, () => onClosed(toast.id)), [toast.id]);

    return h(
        "cds-toast-notification",
        { ref, "data-toast-id": toast.id, class: "carbonite-toast" },
        h("span", { slot: "title" }, title),
        subtitle == null ? null : h("span", { slot: "subtitle" }, subtitle),
        caption == null ? null : h("span", { slot: "caption" }, caption)
    );
}

/**
 * The area for toast notifications: Carbon's pop-up messages, stacked in the
 * top-right corner of the window. Put one in the layout, then send it a
 * toast from any callback by setting `toast`, with `dash_carbonite.toast()`:
 *
 *     @app.callback(Output("toasts", "toast", allow_duplicate=True), ...)
 *     def saved(_):
 *         return dc.toast("Saved", kind="success")
 *
 * Each toast is added to the stack, and closes after its `duration` or
 * when the user closes it. `dash_carbonite.remove_toast(id)` removes one,
 * and a toast with the `id` of one showing replaces it.
 */
export default function Notifications({ id, toast, className, style }) {
    const [toasts, setToasts] = useState([]);

    // Each new `toast` from a callback (Dash gives a new object even for the
    // same toast again)
    useLayoutEffect(() => {
        if (toast != null) {
            setToasts(current => applyToasts(current, toast));
        }
    }, [toast]);

    const closed = toastId => setToasts(current => current.filter(shown => shown.id !== toastId));

    return h(
        "div",
        { id, className: ["carbonite-toast-stack", className].filter(Boolean).join(" "), style },
        toasts.map(shown => h(Toast, { key: shown.key, toast: shown, onClosed: closed }))
    );
}

Notifications.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * Set by callbacks to show a toast: a dict from `dash_carbonite.toast()`
     * (`title`, and optionally `subtitle`, `caption`, `kind`, `duration` in
     * seconds or None to stay until closed, `close_button`, `low_contrast`
     * and `id`), one from `dash_carbonite.remove_toast()`, or a list of
     * them.
     */
    toast: PropTypes.oneOfType([PropTypes.object, PropTypes.arrayOf(PropTypes.object)]),

    /**
     * CSS classes for the area.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the area.
     */
    style: PropTypes.object
};
