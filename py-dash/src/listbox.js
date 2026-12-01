// Shared by Dropdown, ComboBox and MultiSelect: Carbon's list boxes
// (cds-dropdown and the components built on it). Their element handling and
// value encoding (items valued by index) are in the shared controllers
// (srcjs/controllers/choices.js); this renders the items and maps props.
import React from "react";
import { useController, useProperties } from "./element.js";
import { flattenOptions, normalizeOptions } from "../../srcjs/controllers/options.js";

const { createElement: h, useMemo, useRef } = React;

/**
 * Keep a Carbon list box in step with Dash. Returns the element's props and
 * children: `const [attributes, items] = useListBox(...)`, then
 * `React.createElement(tag, attributes, items)` in the component.
 *
 * @param tag The element, e.g. "cds-dropdown"; its items are `${tag}-item`.
 * @param props The component's props.
 * @param options.controller Its controller from srcjs/controllers/choices.js.
 * @param options.multiple Whether `value` is a list (MultiSelect).
 * @param options.attributes Extra attributes for the element.
 * @param options.properties Extra properties to set on the element.
 */
export function useListBox(tag, props, { controller, multiple = false, attributes = {}, properties = {} }) {
    const { id, options, value, label, hide_label, placeholder, helper_text, size, disabled, invalid, invalid_text, className, style, setProps } = props;
    const ref = useRef(null);
    // Carbon's list boxes have no group headings: a group's options are
    // listed in its place
    const items = useMemo(() => flattenOptions(normalizeOptions(options)), [options]);
    const values = useMemo(() => items.map(option => option.value), [items]);

    useProperties(ref, {
        titleText: label,
        hideLabel: hide_label,
        label: placeholder,
        helperText: helper_text,
        size,
        disabled,
        invalid,
        invalidText: invalid_text,
        ...properties
    });

    useController(ref, controller, { value, setProps, values, empty: multiple ? [] : null });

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
                    // By index (see srcjs/controllers/options.js)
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
