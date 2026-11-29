import React from "react";
import PropTypes from "prop-types";
import { popover } from "../../../srcjs/controllers/feedback.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon popover: a small panel (a short explanation, a few settings, a
 * list of links) that opens next to its `trigger`. Clicking the trigger
 * opens and closes it; clicking elsewhere or pressing Escape closes it.
 * `open` follows it, and opens or closes it from a callback.
 */
export default function Popover({
    id,
    trigger,
    children,
    open = false,
    align = "bottom",
    autoalign = false,
    caret = true,
    high_contrast = false,
    drop_shadow = true,
    padded = true,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, { align, autoalign, caret, highContrast: high_contrast, dropShadow: drop_shadow });

    // Element handling: the shared controller in srcjs/controllers/feedback.js
    // (srcjs/popover.js opens it on a click on the trigger)
    useController(ref, popover, { value: open, setProps, prop: "open" });

    return h(
        "cds-popover",
        {
            id,
            ref,
            class: ["carbonite-popover", className].filter(Boolean).join(" "),
            style,
            // For srcjs/popover.js, which sets these before it first opens
            "data-caret": caret ? undefined : "false",
            "data-drop-shadow": drop_shadow ? undefined : "false"
        },
        // Carbon treats the first element in the default slot as the trigger
        h("span", { className: "carbonite-popover__trigger" }, trigger),
        h("cds-popover-content", { slot: "content" }, h("div", { className: padded ? "carbonite-popover__body" : undefined }, children))
    );
}

Popover.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * What opens the popover: e.g. a `Button` or an `Icon`.
     */
    trigger: PropTypes.node,

    /**
     * The popover's content.
     */
    children: PropTypes.node,

    /**
     * Whether it's open.
     */
    open: PropTypes.bool,

    /**
     * Where it opens, relative to the trigger.
     */
    align: PropTypes.oneOf([
        "bottom",
        "bottom-start",
        "bottom-end",
        "top",
        "top-start",
        "top-end",
        "left",
        "left-start",
        "left-end",
        "right",
        "right-start",
        "right-end"
    ]),

    /**
     * Whether to move it to stay in the window.
     */
    autoalign: PropTypes.bool,

    /**
     * Whether it has a caret pointing at the trigger.
     */
    caret: PropTypes.bool,

    /**
     * Whether to use Carbon's high-contrast (dark) style.
     */
    high_contrast: PropTypes.bool,

    /**
     * Whether it has a drop shadow.
     */
    drop_shadow: PropTypes.bool,

    /**
     * Whether to pad the content.
     */
    padded: PropTypes.bool,

    /**
     * CSS classes for the popover element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the popover element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
