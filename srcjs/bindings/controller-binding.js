// A Shiny input binding over a controller from srcjs/controllers/, which
// handles the Carbon element (its events, quirks and value encoding) for
// every framework. The binding only adapts it to Shiny:
//
// - getValue: the controller's read(), with `emptyValue` for no choice
// - subscribe: the controller's subscribe(). A controller reports changes
//   that come in bursts (dragging, typing) with onChange(true); with a
//   `ratePolicy`, Shiny applies it to those.
// - receiveMessage (update_carbon_*()): new choices (`render`), then any
//   other keys as Carbon properties (limits before the value, so a new value
//   outside the old ones isn't clamped), then the value (`write`)
import { updateCarbonAttributes } from "./utils.js";

/**
 * @param name The binding's name, e.g. "carbon.dropdown".
 * @param selector The elements it binds, e.g. "cds-dropdown[id]".
 * @param controller The element's controller.
 * @param options.valueKey The message key for the value ("value"; a
 *   toggle's is "toggled").
 * @param options.emptyValue What Shiny sees when nothing is chosen (the
 *   controller reads null): "" for the single-choice inputs, as before.
 * @param options.ratePolicy Shiny's rate policy for the changes the
 *   controller says can wait, e.g. { policy: "debounce", delay: 250 }.
 * @param options.type The value's Shiny type, e.g. "shiny.date" (R gets
 *   Dates).
 */
export function registerControllerBinding(
    name,
    selector,
    controller,
    { valueKey = "value", emptyValue = null, ratePolicy = null, type = null } = {}
) {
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
            el._carboniteUnsubscribe = controller.subscribe(el, canWait =>
                callback(Boolean(ratePolicy && canWait === true))
            );
        },

        unsubscribe(el) {
            el._carboniteUnsubscribe?.();
            delete el._carboniteUnsubscribe;
            delete el._carboniteCallback;
        },

        receiveMessage(el, data) {
            const { [valueKey]: value, choices, ...attributes } = data;
            // Keep the current choice if it's still an option, unless the
            // message sets one
            const current = choices !== undefined && controller.render ? controller.read(el) : undefined;

            if (current !== undefined) {
                controller.render(el, choices);
            }

            updateCarbonAttributes(el, attributes);
            if ("disabled" in attributes) {
                controller.setDisabled?.(el, Boolean(attributes.disabled));
            }

            if (value !== undefined) {
                controller.write(el, value);
            } else if (current !== undefined) {
                controller.write(el, current);
            }
            if (current !== undefined) {
                controller.refresh?.(el);
            }

            // Tell Shiny the value may have changed (it sends only changes)
            el._carboniteCallback?.();
        }
    });

    if (ratePolicy) {
        binding.getRatePolicy = () => ratePolicy;
    }
    if (type) {
        binding.getType = () => type;
    }

    Shiny.inputBindings.register(binding, name);
    return binding;
}
