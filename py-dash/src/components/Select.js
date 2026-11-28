import React from "react";
import PropTypes from "prop-types";
import { useEvent, useProperties } from "../element.js";
import { flattenOptions, normalizeOptions } from "../options.js";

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
    const items = useMemo(() => normalizeOptions(options), [options]);
    const selected = value == null ? "" : String(value);

    useProperties(ref, {
        value: selected,
        labelText: label,
        placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    useEvent(ref, "cds-select-selected", event => {
        // The native select's values are strings: report the option's own
        // value, so a numeric value comes back as a number
        const option = flattenOptions(items).find(item => String(item.value) === event.detail.value);

        setProps({ value: option ? option.value : event.detail.value });
    });

    // Carbon renders its <select> from these items' attributes. React 18 sets
    // custom elements' attributes as given, so a boolean attribute is
    // passed only when true ("" sets it; false would set it to "false").
    // `selected` keeps the native select on the value when the options
    // change.
    const item = option =>
        h(
            "cds-select-item",
            {
                key: `item-${String(option.value)}`,
                value: String(option.value),
                disabled: option.disabled ? "" : undefined,
                selected: String(option.value) === selected ? "" : undefined
            },
            option.label
        );

    return h(
        "cds-select",
        { id, ref, class: className, style },
        items.map((option, i) =>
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
