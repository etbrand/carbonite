// Controllers for the stateful display elements: disclosures (an expandable
// tile, an accordion item), tabs, and the interactive tags. Same interface as
// simple.js (read, write, subscribe), shared by the Shiny bindings and the
// Dash wrappers.

function listen(el, type, handler) {
    el.addEventListener(type, handler);
    return () => el.removeEventListener(type, handler);
}

// A boolean property that may still be an attribute before Carbon upgrades
// the element
function isOn(el, property) {
    return typeof el[property] === "boolean" ? el[property] : el.hasAttribute(property);
}

// Something that opens and closes: `property` holds whether it's open, and
// Carbon fires `event` after the user toggles it
function disclosure(property, event) {
    return {
        read: el => isOn(el, property),
        write(el, value) {
            el[property] = Boolean(value);
        },
        subscribe: (el, onChange) => listen(el, event, () => onChange())
    };
}

// cds-expandable-tile: whether it's expanded
export const expandableTile = disclosure("expanded", "cds-expandable-tile-toggled");

// cds-accordion-item: whether it's open
export const accordionItem = disclosure("open", "cds-accordion-item-toggled");

// cds-tabs: the selected tab's value (each cds-tab's `value`), or null.
// Writing it selects that tab, which shows its panel (the tab's `target`).
export const tabs = {
    read: el => el.value || null,
    write(el, value) {
        el.value = value == null ? "" : String(value);
    },
    subscribe: (el, onChange) => listen(el, "cds-tabs-selected", () => onChange())
};

// cds-selectable-tag: whether it's selected
export const selectableTag = {
    read: el => isOn(el, "selected"),
    write(el, value) {
        el.selected = Boolean(value);
        el.toggleAttribute("selected", Boolean(value));
    },
    subscribe: (el, onChange) => listen(el, "cds-selectable-tag-selected", () => onChange())
};

// cds-dismissible-tag: whether the user has dismissed (closed) it. Writing
// false shows it again.
export const dismissibleTag = {
    read: el => (typeof el.open === "boolean" ? !el.open : el.getAttribute("open") === "false"),
    write(el, dismissed) {
        el.open = !dismissed;
    },
    subscribe: (el, onChange) => listen(el, "cds-dismissible-tag-closed", () => onChange())
};

// cds-operational-tag: a tag that acts as a button. subscribe() reports
// clicks, and stops Carbon from toggling it to a selected state.
export const operationalTag = {
    subscribe: (el, onClick) =>
        listen(el, "cds-operational-tag-beingselected", event => {
            event.preventDefault();
            onClick();
        })
};

// cds-content-switcher: the selected option's value (each
// cds-content-switcher-item's `value`), or null. Carbon shows the selected
// option's panel (the element its `target` names) and hides the others.

const switcherItems = el => [...el.querySelectorAll(":scope > cds-content-switcher-item")];

// The panel an option shows, if it has one
export function switcherPanel(item) {
    const target = item.getAttribute("target");
    return target ? document.getElementById(target) : null;
}

// Select the option with this value as Carbon does for a user's choice,
// minus the focus change. Returns whether anything changed: nothing does for
// an unknown value, a disabled option or the option already selected.
export function selectSwitcherValue(el, value) {
    const all = switcherItems(el);
    const index = all.findIndex(item => item.getAttribute("value") === value);
    const item = all[index];
    if (!item || isOn(item, "disabled") || isOn(item, "selected")) {
        return false;
    }

    el.value = value;
    all.forEach((other, i) => {
        const on = other === item;
        other.selected = on;
        other.toggleAttribute("selected", on);
        // Carbon hides the divider right after the selected option
        other.hideDivider = i === index + 1;

        const panel = switcherPanel(other);
        if (panel) {
            panel.hidden = !on;
        }
    });

    return true;
}

export const contentSwitcher = {
    read(el) {
        const selected = switcherItems(el).find(item => isOn(item, "selected"));
        // Before Carbon upgrades the element, `value` is only an attribute
        return selected?.getAttribute("value") ?? ((el.value ?? el.getAttribute("value")) || null);
    },
    write(el, value) {
        const [first] = [].concat(value ?? []);
        if (first != null) {
            selectSwitcherValue(el, String(first));
        }
    },
    subscribe: (el, onChange) => listen(el, "cds-content-switcher-selected", () => onChange())
};
