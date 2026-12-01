import React from "react";
import PropTypes from "prop-types";
import { dropdown } from "../../../srcjs/controllers/choices.js";
import { useListBox } from "../listbox.js";

const TAG = "cds-dropdown";

/**
 * A Carbon dropdown: a styled list to choose one option from. `value` is the
 * chosen option's value, or None while nothing is chosen (the dropdown then
 * shows `placeholder`). For a native drop-down, use `Select`; to filter the
 * options by typing, `ComboBox`.
 */
export default function Dropdown({
    id,
    options = [],
    value = null,
    label,
    hide_label = false,
    placeholder = "Choose an option",
    helper_text,
    size = "md",
    disabled = false,
    invalid = false,
    invalid_text,
    className,
    style,
    setProps
}) {
    const [attributes, items] = useListBox(
        TAG,
        { id, options, value, label, hide_label, placeholder, helper_text, size, disabled, invalid, invalid_text, className, style, setProps },
        { controller: dropdown }
    );

    return React.createElement(TAG, attributes, items);
}

Dropdown.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The choices: a list of strings or numbers (each both label and
     * value), a dict of {value: label}, or a list of dicts with `label`,
     * `value` and optionally `disabled`.
     */
    options: PropTypes.oneOfType([
        PropTypes.arrayOf(
            PropTypes.oneOfType([
                PropTypes.string,
                PropTypes.number,
                PropTypes.shape({
                    label: PropTypes.string,
                    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
                    disabled: PropTypes.bool
                })
            ])
        ),
        PropTypes.objectOf(PropTypes.string)
    ]),

    /**
     * The chosen option's value, or None for none.
     */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),

    /**
     * The label above the dropdown.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * Text shown in the dropdown while nothing is chosen.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the dropdown.
     */
    helper_text: PropTypes.string,

    /**
     * The dropdown's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether the dropdown can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the dropdown as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the dropdown when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the dropdown element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the dropdown element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
