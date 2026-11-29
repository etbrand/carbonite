// Controllers for the choice inputs. Same interface as simple.js (read,
// write, subscribe), plus:
//
//   refresh(el)           -> after the items change: Carbon re-reads them for
//                            the selection only when `value` changes
//   render(el, options)   -> replace the items (for Shiny's update messages;
//                            React renders the Dash wrappers' items)
//
// Items are valued by index; see options.js.
import { decode, encode, renderItems, toArray } from "./options.js";

function listen(el, type, handler) {
    el.addEventListener(type, handler);
    return () => el.removeEventListener(type, handler);
}

function requestValueUpdate(el) {
    el.requestUpdate?.("value");
}

function makeItem(tag, labelAttribute) {
    return (option, index) => {
        const item = document.createElement(tag);
        item.setAttribute("value", String(index));
        if (labelAttribute) {
            item.setAttribute(labelAttribute, option.label);
        } else {
            item.textContent = option.label;
        }
        return item;
    };
}

// cds-select: a native drop-down. Its items' `selected` attributes pick the
// shown option on first render; afterwards, `value`.
export const select = {
    read: el => decode(el, el.value),
    write(el, value) {
        el.value = encode(el, value);
    },
    refresh: requestValueUpdate,
    subscribe: (el, onChange) => listen(el, "cds-select-selected", () => onChange()),
    render(el, options) {
        renderItems(el, options, {
            itemSelector: "cds-select-item, cds-select-item-group",
            makeItem: makeItem("cds-select-item"),
            groupTag: "cds-select-item-group"
        });
    }
};

// cds-dropdown, cds-combo-box and cds-multi-select: Carbon's list boxes. No
// groups: a group's options are listed in its place.
function listBox(tag, { multiple = false, selectEvent, toggleEvent }) {
    return {
        read(el) {
            if (!multiple) {
                return decode(el, el.value);
            }
            const itemValues = el.value ? String(el.value).split(",") : [];
            return itemValues.map(v => decode(el, v)).filter(v => v !== null);
        },

        write(el, value) {
            el.value = multiple
                ? toArray(value)
                      .map(v => encode(el, v))
                      .filter(Boolean)
                      .join(",")
                : encode(el, value);
        },

        refresh: requestValueUpdate,

        subscribe(el, onChange) {
            const stops = [listen(el, selectEvent, () => onChange())];

            // A close can change the value without a select event (a combo
            // box cleared by deleting its text): Carbon sets it while
            // updating after the close, so re-read once that's done
            if (toggleEvent) {
                stops.push(
                    listen(el, toggleEvent, () => {
                        if (!el.open) {
                            Promise.resolve(el.updateComplete).then(() => onChange());
                        }
                    })
                );
            }
            return () => stops.forEach(stop => stop());
        },

        render(el, options) {
            renderItems(el, options, { itemSelector: `${tag}-item`, makeItem: makeItem(`${tag}-item`) });
        }
    };
}

export const dropdown = listBox("cds-dropdown", { selectEvent: "cds-dropdown-selected" });

export const comboBox = listBox("cds-combo-box", {
    selectEvent: "cds-combo-box-selected",
    toggleEvent: "cds-combo-box-toggled"
});

export const multiSelect = {
    ...listBox("cds-multi-select", { multiple: true, selectEvent: "cds-multi-select-selected" }),

    // Server-rendered markup marks the chosen items `selected`; set the
    // value from them too, or Carbon's count badge doesn't show
    initialize(el) {
        const itemValues = [...el.querySelectorAll("cds-multi-select-item[selected]")].map(item => item.getAttribute("value"));
        if (itemValues.length) {
            el.value = itemValues.join(",");
        }
    }
};

// cds-checkbox-group: no value of its own; each checkbox is checked or not.
const checkboxes = el => [...el.querySelectorAll("cds-checkbox")];

export const checkboxGroup = {
    read: el =>
        checkboxes(el)
            .filter(checkbox => checkbox.checked)
            .map(checkbox => decode(el, checkbox.value ?? checkbox.getAttribute("value")))
            .filter(v => v !== null),

    write(el, value) {
        const wanted = new Set(toArray(value).map(v => encode(el, v)));
        checkboxes(el).forEach(checkbox => {
            const checked = wanted.has(String(checkbox.value ?? checkbox.getAttribute("value")));
            if (checkbox.checked !== checked) {
                checkbox.checked = checked;
            }
        });
    },

    // Nothing to refresh: write() sets each checkbox
    refresh() {},

    subscribe: (el, onChange) => listen(el, "cds-checkbox-changed", () => onChange()),

    render(el, options) {
        renderItems(el, options, { itemSelector: "cds-checkbox", makeItem: makeItem("cds-checkbox", "label-text") });
    }
};

// cds-radio-button-group: the group's `value` checks the matching button.
const radios = el => [...el.querySelectorAll("cds-radio-button")];

export const radioGroup = {
    // From the checked button: the group's own value is only set once the
    // user picks (or write() sets it)
    read(el) {
        const checked = radios(el).find(radio => radio.checked);
        return checked ? decode(el, checked.value ?? checked.getAttribute("value")) : null;
    },

    write(el, value) {
        el.value = encode(el, value);
        // Before Carbon has upgraded the group (or for buttons added since),
        // check the buttons too
        radios(el).forEach(radio => {
            radio.checked = String(radio.value ?? radio.getAttribute("value")) === el.value;
        });
    },

    refresh: requestValueUpdate,

    // Each button's change event bubbles to the group; read() finds the
    // checked one
    subscribe: (el, onChange) => listen(el, "cds-radio-button-changed", () => onChange()),

    render(el, options) {
        renderItems(el, options, {
            itemSelector: "cds-radio-button",
            makeItem: (option, index) => {
                const radio = makeItem("cds-radio-button", "label-text")(option, index);
                // The buttons share the group's name, as the R markup sets it
                radio.setAttribute("name", el.getAttribute("name") || el.id);
                return radio;
            }
        });
    }
};


// cds-structured-list with single selection: the selected row's value, or
// null. Each row's `selection-value` is its key (R markup; a number with
// `data-row-key-type="index"`) or its index into the element's values (Dash).
//
// Carbon fires no event when the selection changes: each row selects itself
// in its own click/keydown listener (arrow keys move the selection through
// Carbon's radio group manager). So listen for those events on the list,
// which run after the row's, and read the rows' `selected` state.

const listRows = el => [...el.querySelectorAll(":scope > cds-structured-list-body > cds-structured-list-row")];
const rowSelected = row => (typeof row.selected === "boolean" ? row.selected : row.hasAttribute("selected"));

export const structuredList = {
    read(el) {
        const row = listRows(el).find(rowSelected);
        const value = decode(el, row?.getAttribute("selection-value"));
        return value !== null && el.dataset.rowKeyType === "index" ? Number(value) : value;
    },
    write(el, value) {
        const wanted = encode(el, toArray(value)[0]);
        let found = false;

        listRows(el).forEach(row => {
            const on = !found && wanted !== "" && row.getAttribute("selection-value") === wanted;
            if (on) found = true;
            row.selected = on;
            row.toggleAttribute("selected", on);
            // Keep Carbon's roving focus on the selected row
            row.tabIndex = on ? 0 : -1;
        });
    },
    subscribe(el, onChange) {
        const changed = () => Promise.resolve().then(() => onChange());
        const stops = ["click", "keydown"].map(type => listen(el, type, changed));
        return () => stops.forEach(stop => stop());
    }
};
