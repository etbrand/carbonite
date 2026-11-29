// carbon_menu_button() / carbon_overflow_menu(): the value is the chosen
// item's `data-value`, sent as an event, so observeEvent() runs every time
// an item is chosen, even the same one twice (like an action button). The
// element handling (which clicks choose an item) is in
// srcjs/controllers/simple.js, shared with the Dash package.
import { menu } from "../controllers/simple.js";
import { updateCarbonAttributes } from "./utils.js";

export { chosenItem } from "../controllers/simple.js";

const carbonMenuBinding = new Shiny.InputBinding();

$.extend(carbonMenuBinding, {
    find(scope) {
        return $(scope).find(".carbonite-menu[id]");
    },

    getValue(el) {
        return el._carbonMenuValue ?? null;
    },

    subscribe(el) {
        el._carboniteUnsubscribe?.();
        el._carboniteUnsubscribe = menu.subscribe(el, value => {
            el._carbonMenuValue = value;
            // With the "event" priority, choosing the same item again still
            // reaches the server; the binding callback would drop repeats.
            Shiny.setInputValue(el.id, value, { priority: "event" });
        });
    },

    unsubscribe(el) {
        el._carboniteUnsubscribe?.();
        delete el._carboniteUnsubscribe;
    },

    // update_carbon_menu(): `label` and `disabled` are properties of both
    // cds-menu-button and cds-overflow-menu.
    receiveMessage(el, data) {
        updateCarbonAttributes(el, data);
    }
});

Shiny.inputBindings.register(carbonMenuBinding, "carbon.menu");
