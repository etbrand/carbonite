// carbon_progress_indicator(inputId = ): the value is the current step's
// number, from 1. The element handling (Carbon counts steps from 0; making
// steps clickable with `data-clickable`) is in srcjs/controllers/feedback.js,
// shared with the Dash package. update_carbon_progress_indicator() sends the
// step number as `current`.
import { progressIndicator } from "../controllers/feedback.js";
import { registerControllerBinding } from "./controller-binding.js";

export { goToStep } from "../controllers/feedback.js";

registerControllerBinding(
    "carbon.progressIndicator",
    "cds-progress-indicator[id]",
    {
        read: el => progressIndicator.read(el) + 1,
        write: (el, step) => progressIndicator.write(el, step == null ? null : Number(step) - 1),
        subscribe: progressIndicator.subscribe
    },
    { valueKey: "current" }
);
