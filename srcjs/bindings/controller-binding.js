// A Shiny input binding over a controller from srcjs/controllers/, which
// handles the Carbon element (its events, quirks and value encoding) for
// every framework. The binding only adapts it to Shiny:
//
// - getValue: the controller's read(), with `emptyValue` for no choice
// - subscribe: the controller's subscribe()
// - receiveMessage (update_carbon_*()): new choices (`render`), then the
//   value (`write`), then any other keys as Carbon properties
import { updateCarbonAttributes } from "./utils.js";

/**
 * @param name The binding's name, e.g. "carbon.dropdown".
 * @param selector The elements it binds, e.g. "cds-dropdown[id]".
 * @param controller The element's controller.
 * @param options.valueKey The message key for the value ("value"; a
 *   toggle's is "toggled").
 * @param options.emptyValue What Shiny sees when nothing is chosen (the
 *   controller reads null): "" for the single-choice inputs, as before.
 */
export function registerControllerBinding(name, selector, controller, { valueKey = "value", emptyValue = null } = {}) {
    const binding = new Shiny.InputBinding();

    $.extend(binding, {
        find(scope) {
            return $(scope).find(selector);
        },

        initialize(el) {
            controller.initialize?.(el);
        },

        getValue(el) {
            const value = controller.read(el);
            return value === null ? emptyValue : value;
        },

        subscribe(el, callback) {
            el._carboniteUnsubscribe?.();
            el._carboniteCallback = () => callback(false);
            el._carboniteUnsubscribe = controller.subscribe(el, el._carboniteCallback);
        },

        unsubscribe(el) {
            el._carboniteUnsubscribe?.();
            delete el._carboniteUnsubscribe;
            delete el._carboniteCallback;
        },

        receiveMessage(el, data) {
            const { [valueKey]: value, choices, ...attributes } = data;

            if (choices !== undefined && controller.render) {
                // Keep the current choice if it's still an option, unless
                // the message sets one
                const current = controller.read(el);
                controller.render(el, choices);
                controller.write(el, value !== undefined ? value : current);
                controller.refresh?.(el);
            } else if (value !== undefined) {
                controller.write(el, value);
            }

            updateCarbonAttributes(el, attributes);
            // Tell Shiny the value may have changed (it sends only changes)
            el._carboniteCallback?.();
        }
    });

    Shiny.inputBindings.register(binding, name);
    return binding;
}
