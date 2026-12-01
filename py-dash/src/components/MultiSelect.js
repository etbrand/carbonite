import React from "react";
import PropTypes from "prop-types";
import { multiSelect } from "../../../srcjs/controllers/choices.js";
import { useListBox } from "../listbox.js";

const TAG = "cds-multi-select";

/**
 * A Carbon multi-select: a dropdown of checkboxes, to choose any number of
 * options. `value` is the list of chosen options' values, in the options'
 * order; an empty list while none are chosen.
 */
export default function MultiSelect({
    id,
    options = [],
    value = [],
    label,
    hide_label = false,
    placeholder = "Choose options",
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
            multiple: true,
            controller: multiSelect,
            // Keep the options in their given order: Carbon otherwise moves
            // the chosen ones to the top. An attribute, so it applies from
            // the first render.
            attributes: { "selection-feedback": "fixed" }
        }
    );

    return React.createElement(TAG, attributes, items);
}

MultiSelect.propTypes = {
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
     * The chosen options' values.
     */
    value: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),

    /**
     * The label above the multi-select.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * Text shown in the multi-select, after the count of chosen options.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the multi-select.
     */
    helper_text: PropTypes.string,

    /**
     * The multi-select's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether the multi-select can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the multi-select as invalid, with `invalid_text` below
     * it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the multi-select when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the multi-select element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the multi-select element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
