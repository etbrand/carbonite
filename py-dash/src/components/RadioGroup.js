import React from "react";
import PropTypes from "prop-types";
import { radioGroup } from "../../../srcjs/controllers/choices.js";
import { flattenOptions, normalizeOptions } from "../../../srcjs/controllers/options.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useId, useMemo, useRef } = React;

/**
 * A group of Carbon radio buttons, to choose one option. `value` is the
 * chosen option's value, or None while none is chosen.
 */
export default function RadioGroup({
    id,
    options = [],
    value = null,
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
    // The buttons' shared `name` (the group passes it on), unique per group
    const name = `${id ?? "radio"}-${useId()}`;

    useProperties(ref, {
        name,
        legendText: label,
        helperText: helper_text,
        orientation,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // Element handling and value encoding (buttons valued by index): the
    // shared controller in srcjs/controllers/choices.js
    useController(ref, radioGroup, { value, setProps, values });

    return h(
        "cds-radio-button-group",
        { id, ref, class: className, style },
        items.map((option, i) =>
            h("cds-radio-button", {
                key: `${typeof option.value}:${String(option.value)}`,
                value: String(i),
                "label-text": option.label,
                disabled: option.disabled ? "" : undefined
            })
        )
    );
}

RadioGroup.propTypes = {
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
     * The group's label (its legend).
     */
    label: PropTypes.string,

    /**
     * Help text below the radio buttons.
     */
    helper_text: PropTypes.string,

    /**
     * "vertical" (one button per line) or "horizontal" (in a row).
     */
    orientation: PropTypes.oneOf(["vertical", "horizontal"]),

    /**
     * Whether the radio buttons can't be changed.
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
