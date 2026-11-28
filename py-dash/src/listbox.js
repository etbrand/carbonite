// Shared by Dropdown, ComboBox and MultiSelect: Carbon's list boxes
// (cds-dropdown and the components built on it).
//
// Each item's `value` attribute is its index in `options`, mapped back to
// the option's own value when reporting to Dash. Carbon compares item values
// as strings and joins a multi-select's into one comma-separated string, so
// real values would break on numbers (reported as strings) and on values
// containing commas.
import React from "react";
import { useEvent, useProperties } from "./element.js";
import { flattenOptions, normalizeOptions } from "./options.js";

const { createElement: h, useLayoutEffect, useMemo, useRef } = React;

// The index of `value` among the options, or -1. Exact match first; then as
// strings, so "2" finds the option 2 (and the other way round).
function indexOf(options, value) {
    const exact = options.findIndex(option => option.value === value);
    return exact >= 0 ? exact : options.findIndex(option => String(option.value) === String(value));
}

function toElementValue(options, value, multiple) {
    if (multiple) {
        const values = value == null ? [] : Array.isArray(value) ? value : [value];
        return values
            .map(v => indexOf(options, v))
            .filter(i => i >= 0)
            .join(",");
    }

    const index = value == null ? -1 : indexOf(options, value);
    return index >= 0 ? String(index) : "";
}

function fromElementValue(options, elementValue, multiple) {
    const values = elementValue ? String(elementValue).split(",") : [];
    const picked = values.map(i => options[Number(i)]).filter(Boolean).map(option => option.value);

    return multiple ? picked : picked.length ? picked[0] : null;
}

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Keep a Carbon list box in step with Dash. Returns the element's props and
 * children: `const [attributes, items] = useListBox(...)`, then
 * `React.createElement(tag, attributes, items)` in the component.
 *
 * @param tag The element, e.g. "cds-dropdown"; its items are `${tag}-item`.
 * @param props The component's props.
 * @param options.multiple Whether `value` is a list (MultiSelect).
 * @param options.selectEvent Carbon's event after the user selects.
 * @param options.toggleEvent Carbon's event after the list opens or closes,
 *   when a close can change the value without `selectEvent` (ComboBox).
 * @param options.attributes Extra attributes for the element.
 * @param options.properties Extra properties to set on the element.
 */
export function useListBox(tag, props, { multiple = false, selectEvent, toggleEvent, attributes = {}, properties = {} }) {
    const { id, options, value, label, placeholder, helper_text, size, disabled, invalid, invalid_text, className, style, setProps } = props;
    const ref = useRef(null);
    // Carbon's list boxes have no group headings: a group's options are
    // listed in its place
    const items = useMemo(() => flattenOptions(normalizeOptions(options)), [options]);

    useProperties(ref, {
        value: toElementValue(items, value, multiple),
        titleText: label,
        label: placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text,
        ...properties
    });

    // New options: Carbon re-reads the items for the selection (and the
    // label it shows) only when `value` changes, and the value may not have
    useLayoutEffect(() => {
        ref.current.requestUpdate?.("value");
    }, [items]);

    const report = () => {
        const next = fromElementValue(items, ref.current.value, multiple);

        // Only changes: a callback's own value isn't reported back
        if (!same(next, multiple ? (value ?? []) : value)) {
            setProps({ value: next });
        }
    };

    useEvent(ref, selectEvent, report);

    // A close can change the value without a select event (a combo box
    // cleared by deleting its text). Carbon sets it while updating after the
    // close, so read it once that's done.
    useEvent(ref, toggleEvent, () => {
        if (!ref.current.open) {
            Promise.resolve(ref.current.updateComplete).then(report);
        }
    });

    // The element's props and children; the component calls createElement
    // (react-docgen recognises a component by that call)
    return [
        { id, ref, class: className, style, ...attributes },
        items.map((option, index) =>
            h(
                `${tag}-item`,
                {
                    // By value, so an item keeps its state when options are
                    // added or removed around it
                    key: `${typeof option.value}:${String(option.value)}`,
                    value: String(index),
                    // React 18 sets custom elements' attributes as given:
                    // pass boolean attributes only when true
                    disabled: option.disabled ? "" : undefined
                },
                option.label
            )
        )
    ];
}
