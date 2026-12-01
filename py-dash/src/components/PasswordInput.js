import React from "react";
import PropTypes from "prop-types";
import { text } from "../../../srcjs/controllers/simple.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon password input: the text is hidden, with a button to show it.
 * `value` is updated as the user types, so it reaches the server with every
 * keystroke, as with `dcc.Input(type="password")`.
 */
export default function PasswordInput({
    id,
    value = "",
    label,
    hide_label = false,
    placeholder,
    helper_text,
    size = "md",
    show_password_label = "Show password",
    hide_password_label = "Hide password",
    autocomplete = "current-password",
    disabled = false,
    invalid = false,
    invalid_text,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, {
        label,
        hideLabel: hide_label,
        placeholder,
        helperText: helper_text,
        size,
        showPasswordLabel: show_password_label,
        hidePasswordLabel: hide_password_label,
        autocomplete,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // Element handling: the shared controller in
    // srcjs/controllers/simple.js
    useController(ref, text, { value, setProps, empty: null });

    return h("cds-password-input", { id, ref, class: className, style });
}

PasswordInput.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The password in the input.
     */
    value: PropTypes.string,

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
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * The show button's label, for screen readers and its tooltip.
     */
    show_password_label: PropTypes.string,

    /**
     * The hide button's label, for screen readers and its tooltip.
     */
    hide_password_label: PropTypes.string,

    /**
     * The browser's autofill hint: "current-password" for a sign-in form,
     * "new-password" for choosing one (so password managers suggest one).
     */
    autocomplete: PropTypes.string,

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
