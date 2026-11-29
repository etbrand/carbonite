// Carbon bug: `cds-number-input` (type "number", the default) writes its
// value back into its <input> on every update, as the user types. The
// browser already shows what they typed, so the write only moves the caret:
// after "4.5" and a backspace, Carbon rewrites "4." as "4" with the caret at
// the start, and further backspaces do nothing. (A number <input> reports
// "4." as "4", and a lone "-" as "".)
//
// The text comes from a Lit `.value` binding, which writes whenever the new
// text differs from the last it wrote. When the <input> already shows the
// number Carbon is about to write, hand Lit the text it wrote last, so it
// leaves the <input> alone. A different number (from a callback, R's
// update_carbon_number_input(), or the step buttons) is still written.

// Whether a number <input> showing `shown` (its `value`) already shows
// `next`. "" is empty or unfinished ("-", "1e"): only an empty value matches.
export function showsNumber(shown, next) {
    if (next === "" || next == null) {
        return shown === "";
    }
    return shown !== "" && Number(shown) === Number(next);
}

export function patchNumberInput(NumberInput) {
    if (NumberInput.prototype._carbonitePatched) return;

    // Carbon calls this only from render(), for the <input>'s `.value`
    const { _getInputValue: getInputValue } = NumberInput.prototype;

    NumberInput.prototype._getInputValue = function () {
        const next = getInputValue.call(this);
        const written = this._carboniteWrittenValue;

        if (this.type === "number" && this._input && written !== undefined && next !== written &&
            showsNumber(this._input.value, next)) {
            return written;
        }

        this._carboniteWrittenValue = next;
        return next;
    };
    NumberInput.prototype._carbonitePatched = true;
}

// Patch before any number input connects (see accordion.js for why
// synchronously).
const NumberInput = customElements.get("cds-number-input");
if (NumberInput) {
    patchNumberInput(NumberInput);
} else {
    customElements.whenDefined("cds-number-input")
        .then(() => patchNumberInput(customElements.get("cds-number-input")));
}
