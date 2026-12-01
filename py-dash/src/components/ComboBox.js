import React from "react";
import PropTypes from "prop-types";
import { comboBox } from "../../../srcjs/controllers/choices.js";
import { useListBox } from "../listbox.js";

const TAG = "cds-combo-box";

/**
 * A Carbon combo box: a dropdown whose options are filtered as the user
 * types. `value` is the chosen option's value, or None while nothing is
 * chosen. Clearing the text (or its × button) sets it back to None.
 */
export default function ComboBox({
    id,
    options = [],
    value = null,
    label,
    hide_label = false,
    placeholder = "Type or choose an option",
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
        {
            // Including clearing by deleting the text
            controller: comboBox,
            // Hide the options that don't match the text (Carbon otherwise
            // only highlights the first match)
            properties: { shouldFilterItem: true }
        }
    );

    return React.createElement(TAG, attributes, items);
}

ComboBox.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The choices: a list of strings or numbers (each both label and
     * value), a dict of {value: label}, or a list of dicts with `label`,
     * `value` and optionally `disabled`. Typing filters them by label.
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
     * The label above the combo box.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * Text shown in the combo box while it's empty.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the combo box.
     */
    helper_text: PropTypes.string,

    /**
     * The combo box's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether the combo box can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the combo box as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the combo box when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the combo box element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the combo box element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
