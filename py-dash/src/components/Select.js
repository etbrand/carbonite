import React from "react";
import PropTypes from "prop-types";
import { select } from "../../../srcjs/controllers/choices.js";
import { flattenOptions, indexOfValue, normalizeOptions } from "../../../srcjs/controllers/options.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useMemo, useRef } = React;

/**
 * A Carbon select: a native drop-down list of options. `value` is the
 * selected option's value, or None while nothing is selected (the select
 * then shows `placeholder`).
 */
export default function Select({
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
    const ref = useRef(null);
    const normalized = useMemo(() => normalizeOptions(options), [options]);
    const values = useMemo(() => flattenOptions(normalized).map(option => option.value), [normalized]);

    useProperties(ref, {
        labelText: label,
        hideLabel: hide_label,
        placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // Element handling and value encoding (items valued by index): the
    // shared controller in srcjs/controllers/choices.js
    useController(ref, select, { value, setProps, values });

    // Carbon renders its <select> from these items' attributes. `selected`
    // keeps the native select on the value when the options change. React 18
    // sets custom elements' attributes as given, so a boolean attribute is
    // passed only when true ("" sets it; false would set it to "false").
    const selectedIndex = indexOfValue(values, value);
    let index = 0;
    const item = option => {
        const i = index++;
        return h(
            "cds-select-item",
            {
                key: `item-${typeof option.value}:${String(option.value)}`,
                value: String(i),
                disabled: option.disabled ? "" : undefined,
                selected: i === selectedIndex ? "" : undefined
            },
            option.label
        );
    };

    return h(
        "cds-select",
        { id, ref, class: className, style },
        normalized.map((option, i) =>
            option.options
                ? h("cds-select-item-group", { key: `group-${i}`, label: option.label }, option.options.map(item))
                : item(option)
        )
    );
}

Select.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The choices: a list of strings or numbers (each both label and
     * value), a dict of {value: label}, or a list of dicts with `label`,
     * `value` and optionally `disabled`. A dict with `label` and `options`
     * (a list as above) is a group of options under a heading.
     */
    options: PropTypes.oneOfType([
        PropTypes.arrayOf(
            PropTypes.oneOfType([
                PropTypes.string,
                PropTypes.number,
                PropTypes.shape({
                    label: PropTypes.string,
                    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
                    disabled: PropTypes.bool,
                    options: PropTypes.arrayOf(
                        PropTypes.oneOfType([
                            PropTypes.string,
                            PropTypes.number,
                            PropTypes.shape({
                                label: PropTypes.string,
                                value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
                                disabled: PropTypes.bool
                            })
                        ])
                    )
                })
            ])
        ),
        PropTypes.objectOf(PropTypes.string)
    ]),

    /**
     * The selected option's value, or None for none.
     */
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),

    /**
     * The label above the select.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * Text shown while no option is selected.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the select.
     */
    helper_text: PropTypes.string,

    /**
     * The select's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether the select can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the select as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the select when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the select element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the select element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
