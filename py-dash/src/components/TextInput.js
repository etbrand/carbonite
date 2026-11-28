import React from "react";
import PropTypes from "prop-types";
import { useEvent, useProperties } from "../element.js";

/**
 * A Carbon text input. `value` is updated as the user types; set it from a
 * callback to change the text.
 */
export default function TextInput({
    id,
    value = "",
    label,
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
    const ref = React.useRef(null);

    useProperties(ref, {
        value,
        label,
        placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // `cds-text-input` has no custom input event; the inner <input>'s native
    // `input` event is composed, so it reaches the host element, by which
    // time Carbon has updated the host's `value`.
    useEvent(ref, "input", () => {
        setProps({ value: ref.current.value });
    });

    // `class`, not `className`: React 18 passes props to custom elements as
    // attributes under their own names
    return React.createElement("cds-text-input", { id, ref, class: className, style });
}

TextInput.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The text in the input.
     */
    value: PropTypes.string,

    /**
     * The label above the input.
     */
    label: PropTypes.string,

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
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether the input can't be edited.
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
