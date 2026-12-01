import React from "react";
import PropTypes from "prop-types";
import { number } from "../../../srcjs/controllers/simple.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon number input, with step buttons. `value` is a number, or None
 * while the input is empty. Like `dcc.Input(type="number")`, it's updated as
 * the user types or steps.
 */
export default function NumberInput({
    id,
    value = null,
    min,
    max,
    step = 1,
    label,
    hide_label = false,
    placeholder,
    helper_text,
    size = "md",
    disabled = false,
    invalid = false,
    invalid_text,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, {
        // Carbon's unset min and max are "": no limit
        min: min == null ? "" : String(min),
        max: max == null ? "" : String(max),
        step: String(step),
        label,
        hideLabel: hide_label,
        placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text,
        // An empty input is a valid "no value" (None), not an error
        allowEmpty: true
    });

    // Element handling (including Carbon's event order while typing): the
    // shared controller in srcjs/controllers/simple.js
    useController(ref, number, { value, setProps, empty: null });

    return h("cds-number-input", { id, ref, class: className, style });
}

NumberInput.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The number in the input, or None while it's empty.
     */
    value: PropTypes.number,

    /**
     * The smallest number the step buttons go to. None for no limit.
     */
    min: PropTypes.number,

    /**
     * The largest number the step buttons go to. None for no limit.
     */
    max: PropTypes.number,

    /**
     * How much the step buttons add or take away.
     */
    step: PropTypes.number,

    /**
     * The label above the input.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * Text shown while the input is empty.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the input.
     */
    helper_text: PropTypes.string,

    /**
     * The input's height.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Whether the input can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the input as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the input when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the input element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the input element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
