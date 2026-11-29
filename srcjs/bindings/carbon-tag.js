// carbon_selectable_tag(), carbon_dismissible_tag() and
// carbon_operational_tag(). The element handling is in
// srcjs/controllers/display.js, shared with the Dash package.
import { dismissibleTag, operationalTag, selectableTag } from "../controllers/display.js";
import { registerControllerBinding } from "./controller-binding.js";
import { updateCarbonAttributes } from "./utils.js";

// TRUE or FALSE; update_carbon_tag(selected = ) sends the value as `selected`
registerControllerBinding("carbon.selectableTag", "cds-selectable-tag[id]", selectableTag, { valueKey: "selected" });

// NULL until the user dismisses the tag, then TRUE
registerControllerBinding(
    "carbon.dismissibleTag",
    "cds-dismissible-tag[id]",
    { ...dismissibleTag, read: el => (dismissibleTag.read(el) ? true : null) },
    // update_carbon_tag() can't un-dismiss a tag
    { valueKey: "dismissed" }
);

// Clicks, counted like shiny::actionButton(): R treats 0 as "not clicked"
const operationalTagBinding = new Shiny.InputBinding();

$.extend(operationalTagBinding, {
    find(scope) {
        return $(scope).find("cds-operational-tag[id]");
    },

    getValue(el) {
        return Number(el.dataset.clickCount ?? 0);
    },

    getType() {
        return "shiny.action";
    },

    subscribe(el, callback) {
        el._carboniteUnsubscribe?.();
        el._carboniteUnsubscribe = operationalTag.subscribe(el, () => {
            el.dataset.clickCount = this.getValue(el) + 1;
            callback(false);
        });
    },

    unsubscribe(el) {
        el._carboniteUnsubscribe?.();
        delete el._carboniteUnsubscribe;
    },

    receiveMessage(el, data) {
        updateCarbonAttributes(el, data);
    }
});

Shiny.inputBindings.register(operationalTagBinding, "carbon.operationalTag");
