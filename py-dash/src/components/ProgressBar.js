import React from "react";
import PropTypes from "prop-types";
import { setProgress } from "../../../srcjs/controllers/feedback.js";
import { useProperties } from "../element.js";

const { createElement: h, useLayoutEffect, useRef } = React;

/**
 * A Carbon progress bar. Set `value` from a callback to move it; with
 * `value` None it's indeterminate (an animation, for work of unknown
 * length). `status` "finished" or "error" ends it with a check mark or an
 * error.
 */
export default function ProgressBar({
    id,
    value = null,
    max = 100,
    label,
    helper_text,
    status = "active",
    type = "default",
    size = "big",
    hide_label = false,
    className,
    style
}) {
    const ref = useRef(null);

    useProperties(ref, { type, size, hideLabel: hide_label });

    // The shared helper in srcjs/controllers/feedback.js (a null value
    // makes it indeterminate)
    useLayoutEffect(() => {
        setProgress(ref.current, { value, max, label, helperText: helper_text, status });
    }, [value, max, label, helper_text, status]);

    return h("cds-progress-bar", { id, ref, class: className, style });
}

ProgressBar.propTypes = {
    /**
     * The progress, from 0 to `max`; None for an indeterminate bar.
     */
    value: PropTypes.number,

    /**
     * The value of a full bar.
     */
    max: PropTypes.number,

    /**
     * The label above the bar.
     */
    label: PropTypes.string,

    /**
     * Text under the bar, e.g. "3 of 10 files".
     */
    helper_text: PropTypes.string,

    /**
     * "active", "finished" (a full bar with a check mark) or "error".
     */
    status: PropTypes.oneOf(["active", "finished", "error"]),

    /**
     * Carbon's layout: "default", "inline" (label beside the bar) or
     * "indented".
     */
    type: PropTypes.oneOf(["default", "inline", "indented"]),

    /**
     * The bar's thickness.
     */
    size: PropTypes.oneOf(["big", "small"]),

    /**
     * Whether to hide the label (it's still read by screen readers).
     */
    hide_label: PropTypes.bool,

    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * CSS classes for the progress bar element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the progress bar element.
     */
    style: PropTypes.object
};
