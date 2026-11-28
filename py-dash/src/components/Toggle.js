import React from "react";
import PropTypes from "prop-types";
import { toggle } from "../../../srcjs/controllers/simple.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon toggle: an on/off switch. `value` is True while it's on.
 */
export default function Toggle({
    id,
    value = false,
    label,
    on_label = "On",
    off_label = "Off",
    size = "md",
    disabled = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, {
        labelText: label,
        labelA: on_label,
        labelB: off_label,
        // Carbon's default (medium) size is no size
        size: size === "sm" ? "sm" : "",
        disabled
    });

    // Element handling: the shared controller in
    // srcjs/controllers/simple.js
    useController(ref, toggle, { value, setProps, empty: false });

    return h("cds-toggle", { id, ref, class: className, style });
}

Toggle.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * Whether the toggle is on.
     */
    value: PropTypes.bool,

    /**
     * The label above the toggle.
     */
    label: PropTypes.string,

    /**
     * The text beside the toggle while it's on.
     */
    on_label: PropTypes.string,

    /**
     * The text beside the toggle while it's off.
     */
    off_label: PropTypes.string,

    /**
     * The toggle's size: "md" or "sm".
     */
    size: PropTypes.oneOf(["md", "sm"]),

    /**
     * Whether the toggle can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * CSS classes for the toggle element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the toggle element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
