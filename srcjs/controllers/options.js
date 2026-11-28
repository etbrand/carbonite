// Options and values for the choice inputs (select, dropdown, combo box,
// multi-select, checkbox group, radio group), shared by every package.
//
// Value encoding: each item's `value` attribute is its index among the
// options, and the options' own values are kept on the element: as the
// `data-values` attribute (JSON, written by the R package's markup) or the
// `_carboniteValues` property (set by the Dash wrappers and by render()).
// Carbon compares item values as strings and joins a multi-select's into one
// comma-separated string, so with real values numbers would come back as
// strings and values containing commas would break.

// Normalise `options` the way dcc.Dropdown accepts them (and the R package
// sends them):
//
// - a list of strings or numbers: each is both label and value
// - a dict, {value: label}
// - a list of dicts, {label, value, disabled}
// - groups among those: {label, options: [...]}, one level deep
//
// Returns a list of {label, value, disabled} options and {label, options}
// groups.
export function normalizeOptions(options) {
    if (options == null) {
        return [];
    }

    if (!Array.isArray(options)) {
        return Object.entries(options).map(([value, label]) => ({ label: String(label), value, disabled: false }));
    }

    return options.map(option => {
        if (option !== null && typeof option === "object") {
            if (Array.isArray(option.options)) {
                return { label: String(option.label ?? ""), options: normalizeOptions(option.options) };
            }

            return {
                label: String(option.label ?? option.value),
                value: option.value,
                disabled: Boolean(option.disabled)
            };
        }

        return { label: String(option), value: option, disabled: false };
    });
}

// The options inside groups and out, in order (the order of their indices).
export function flattenOptions(options) {
    return options.flatMap(option => (option.options ? option.options : [option]));
}

// A value or list of values as a list (R sends a length-1 vector as a
// scalar, so a value may arrive as "a" or ["a", "b"]).
export function toArray(value) {
    return value == null ? [] : [].concat(value);
}

// The index of `value` among `values`, or -1. Exact match first; then as
// strings, so "2" finds 2 (and the other way round).
export function indexOfValue(values, value) {
    if (value == null) {
        return -1;
    }

    const exact = values.findIndex(v => v === value);
    return exact >= 0 ? exact : values.findIndex(v => String(v) === String(value));
}

// Whether two values Dash would see as the same (None and missing alike).
export const sameValue = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// The element's option values, or null for markup without them (each
// item's value is then its own).
export function valuesOf(el) {
    if (el._carboniteValues) {
        return el._carboniteValues;
    }

    const json = el.dataset?.values;
    if (!json) {
        return null;
    }
    if (el._carboniteValuesJson !== json) {
        el._carboniteValuesJson = json;
        el._carboniteValuesParsed = JSON.parse(json);
    }
    return el._carboniteValuesParsed;
}

export function setValues(el, values) {
    el._carboniteValues = values;
}

// A value as an item value: its index, or "" if it isn't an option
export function encode(el, value) {
    const values = valuesOf(el);

    if (!values) {
        return value == null ? "" : String(value);
    }

    const index = indexOfValue(values, value);
    return index >= 0 ? String(index) : "";
}

// An item value as the option's value, or null for "" or an unknown index
export function decode(el, itemValue) {
    if (itemValue == null || itemValue === "") {
        return null;
    }

    const values = valuesOf(el);
    if (!values) {
        return itemValue;
    }

    const value = values[Number(itemValue)];
    return value === undefined ? null : value;
}

// Replace the element's items with new options (for Shiny's update
// messages; React renders the Dash wrappers' items itself). `makeItem` builds
// one item from a {label, value, disabled} option and its index; groups
// (for a select) become `groupTag` elements.
export function renderItems(el, options, { itemSelector, makeItem, groupTag }) {
    const normalized = normalizeOptions(options);
    const flat = flattenOptions(normalized);

    el.querySelectorAll(itemSelector).forEach(item => item.remove());
    setValues(el, flat.map(option => option.value));

    let index = 0;
    const append = (parent, option) => {
        const item = makeItem(option, index++);
        if (option.disabled) {
            item.setAttribute("disabled", "");
        }
        parent.appendChild(item);
    };

    normalized.forEach(option => {
        if (option.options && groupTag) {
            const group = document.createElement(groupTag);
            group.setAttribute("label", option.label);
            option.options.forEach(child => append(group, child));
            el.appendChild(group);
        } else if (option.options) {
            // No group element (only a select has one): the group's options
            // are listed in its place
            option.options.forEach(child => append(el, child));
        } else {
            append(el, option);
        }
    });
}
