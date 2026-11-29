// carbon_popover(id = ): TRUE while the popover is open, FALSE otherwise.
// The element handling is in srcjs/controllers/feedback.js, shared with the
// Dash package. update_carbon_popover() opens or closes it from the server.
import { popover } from "../controllers/feedback.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.popover", "cds-popover.carbonite-popover[id]", popover, { valueKey: "open" });
