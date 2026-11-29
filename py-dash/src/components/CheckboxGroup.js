import React from "react";
import PropTypes from "prop-types";
import { checkboxGroup } from "../../../srcjs/controllers/choices.js";
import { flattenOptions, normalizeOptions } from "../../../srcjs/controllers/options.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useMemo, useRef } = React;

/**
 * A group of Carbon checkboxes, to choose any number of options. `value` is
 * the list of checked options' values, in the options' order; an empty list
 * while none are checked.
 */
export default function CheckboxGroup({
    id,
    options = [],
    value = [],
    label,
    helper_text,
    orientation = "vertical",
    disabled = false,
    invalid = false,
    invalid_text,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const items = useMemo(() => flattenOptions(normalizeOptions(options)), [options]);
    const values = useMemo(() => items.map(option => option.value), [items]);

    useProperties(ref, {
        legendText: label,
        helperText: helper_text,
        orientation,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // Element handling and value encoding (checkboxes valued by index): the
    // shared controller in srcjs/controllers/choices.js
    useController(ref, checkboxGroup, { value, setProps, values, empty: [] });

    return h(
        "cds-checkbox-group",
        { id, ref, class: className, style },
        items.map((option, index) =>
            h("cds-checkbox", {
                key: `${typeof option.value}:${String(option.value)}`,
                value: String(index),
                "label-text": option.label,
                disabled: option.disabled ? "" : undefined
            })
        )
    );
}

CheckboxGroup.propTypes = {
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
     * The checked options' values.
     */
    value: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.number])),

    /**
     * The group's label (its legend).
     */
    label: PropTypes.string,

    /**
     * Help text below the checkboxes.
     */
    helper_text: PropTypes.string,

    /**
     * "vertical" (one checkbox per line) or "horizontal" (in a row).
     */
    orientation: PropTypes.oneOf(["vertical", "horizontal"]),

    /**
     * Whether the checkboxes can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the group as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the group when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the group element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the group element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
