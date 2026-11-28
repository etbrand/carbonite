// Normalise a Select's `options` the way dcc.Dropdown accepts them:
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

// The options inside groups and out, in order.
export function flattenOptions(options) {
    return options.flatMap(option => (option.options ? option.options : [option]));
}
