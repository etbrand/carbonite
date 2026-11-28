import {
    rebuildCarbonChoices,
    updateCarbonAttributes
} from "./utils.js";

const carbonComboBoxBinding = new Shiny.InputBinding();

$.extend(carbonComboBoxBinding, {
    find(scope) {
        return $(scope).find("cds-combo-box[id]");
    },

    getValue(el) {
        return el.value ?? null;
    },

    subscribe(el, callback) {
        el._carbonInputHandler = () => {
            callback(false);
        };

        // Deleting the text and closing the list (e.g. by leaving the field)
        // clears the value without cds-combo-box-selected: Carbon sets it
        // while updating after the close. Re-read it once that's done; Shiny
        // only sends a value that changed.
        el._carbonToggleHandler = () => {
            if (!el.open) {
                Promise.resolve(el.updateComplete).then(() => callback(false));
            }
        };

        el.addEventListener("cds-combo-box-selected", el._carbonInputHandler);
        el.addEventListener("cds-combo-box-toggled", el._carbonToggleHandler);
    },

    unsubscribe(el) {
        el.removeEventListener("cds-combo-box-selected", el._carbonInputHandler);
        el.removeEventListener("cds-combo-box-toggled", el._carbonToggleHandler);
        delete el._carbonInputHandler;
        delete el._carbonToggleHandler;
    },

    receiveMessage(el, data) {
        if (data.choices !== undefined) {
            rebuildCarbonChoices(el, data);
        }

        updateCarbonAttributes(el, data);
        el._carbonInputHandler?.();
    }
});

Shiny.inputBindings.register(carbonComboBoxBinding, "carbon.comboBox");
