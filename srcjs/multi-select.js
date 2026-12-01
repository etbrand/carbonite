// Show a multi-select's placeholder only while nothing is chosen.
//
// Carbon shows its `label` (the packages' `placeholder`) in the trigger at
// all times, so once options are chosen it reads e.g. "[2 ×] Choose options".
// With a selection, the count tag says what's chosen: render the trigger's
// label empty then. (A filterable multi-select shows `label` as its filter
// input's placeholder, which is left alone.)
import { html } from "lit";

export function patchMultiSelect(MultiSelect) {
    if (MultiSelect.prototype._carbonitePatched) return;

    const { _renderLabel: renderLabel } = MultiSelect.prototype;

    MultiSelect.prototype._renderLabel = function (...args) {
        if (this.filterable || !(this._selectedItemsCount > 0)) {
            return renderLabel.apply(this, args);
        }
        return html`<span id="trigger-label" class="cds--list-box__label"></span>`;
    };
    MultiSelect.prototype._carbonitePatched = true;
}

// Patch before the first render (see accordion-disabled.js)
const MultiSelect = customElements.get("cds-multi-select");
if (MultiSelect) {
    patchMultiSelect(MultiSelect);
} else {
    customElements.whenDefined("cds-multi-select")
        .then(() => patchMultiSelect(customElements.get("cds-multi-select")));
}
