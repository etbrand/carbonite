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
