// Controllers for the inputs whose value lives on the element itself. Each
// framework's adapter (a Shiny input binding, a Dash React wrapper) reads,
// writes and listens through these, so Carbon's events and quirks are
// handled in one place:
//
//   read(el)                -> the input's value
//   write(el, value)        -> set it, without firing change events
//   subscribe(el, onChange) -> call onChange() after the user changes it
//                              (then read() gives the new value); returns a
//                              function that stops listening

function listen(el, type, handler) {
    el.addEventListener(type, handler);
    return () => el.removeEventListener(type, handler);
}

// cds-text-input, cds-textarea and cds-password-input (which extend it).
// They fire no custom input event; the inner field's native `input` event is
// composed, so it reaches the host, by which time Carbon has updated
// `value`.
export const text = {
    read: el => el.value ?? "",
    write(el, value) {
        el.value = value ?? "";
    },
    subscribe: (el, onChange) => listen(el, "input", () => onChange())
};

// cds-toggle
export const toggle = {
    read: el => Boolean(el.toggled),
    write(el, value) {
        el.toggled = Boolean(value);
    },
    subscribe: (el, onChange) => listen(el, "cds-toggle-changed", () => onChange())
};

// cds-number-input: a number, or null while it's empty (or unreadable).
export const number = {
    read(el) {
        const text = el.value;
        if (text === "" || text == null) {
            return null;
        }
        const value = Number(text);
        return Number.isNaN(value) ? null : value;
    },
    write(el, value) {
        el.value = value == null ? "" : String(value);
    },
    // While typing, Carbon fires cds-number-input before it stores the new
    // value: call back once it has (the step buttons store it first)
    subscribe: (el, onChange) => listen(el, "cds-number-input", () => queueMicrotask(onChange))
};

// cds-button: no value; subscribe() reports clicks. Carbon already stops
// clicks on a disabled button.
export const button = {
    subscribe: (el, onClick) =>
        listen(el, "click", () => {
            if (!el.disabled) {
                onClick();
            }
        })
};

// cds-menu-button and cds-overflow-menu (with a cds-menu): subscribe() calls
// onChoose(key) with the chosen item's `data-value` each time one is chosen,
// even the same one twice (an action, like a button).
//
// Carbon menu items fire a plain `click` when chosen, by mouse or keyboard
// (Enter/Space call `click()`). Carbon ignores clicks on disabled items, but
// the event still bubbles, so check `disabled` here too. Items that open a
// submenu aren't actions.
export function chosenItem(event) {
    const item = event.target?.closest?.("cds-menu-item");
    if (!item || item.dataset.value === undefined) return null;

    const disabled = typeof item.disabled === "boolean" ? item.disabled : item.hasAttribute("disabled");
    if (disabled || item.querySelector(":scope > [slot=submenu]")) return null;

    return item;
}

export const menu = {
    subscribe: (el, onChoose) =>
        listen(el, "click", event => {
            const item = chosenItem(event);
            if (item) {
                onChoose(item.dataset.value);
            }
        })
};
