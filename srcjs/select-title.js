// A select's hover text: the chosen option's label, not its value.
//
// Carbon's cds-select gives its native <select> a `title` of its value,
// assuming values read as text. Every package values the items by their
// index (see controllers/options.js), so hovering a select showed "0" or
// "3". After each render, show the chosen option's label instead (the text
// the select shows, in full when it's cut off), or no title while the
// placeholder shows. Lit sets the title again only when the value changes,
// and this runs after that render.

export function syncTitle(el) {
    const select = el.shadowRoot?.querySelector("select");
    if (!select) return;

    const option = select.selectedOptions?.[0];
    // Carbon's placeholder option is disabled and hidden
    const label = option && !(option.disabled && option.hidden) ? option.textContent.trim() : "";
    if (label) {
        select.title = label;
    } else {
        select.removeAttribute("title");
    }
}

export function patchSelect(Select) {
    if (Select.prototype._carbonitePatchedTitle) return;

    const { updated } = Select.prototype;

    Select.prototype.updated = function (...args) {
        updated?.apply(this, args);
        syncTitle(this);
    };
    Select.prototype._carbonitePatchedTitle = true;
}

// Patch before the first render (see accordion-disabled.js)
const Select = customElements.get("cds-select");
if (Select) {
    patchSelect(Select);
} else {
    customElements.whenDefined("cds-select").then(() => patchSelect(customElements.get("cds-select")));
}
