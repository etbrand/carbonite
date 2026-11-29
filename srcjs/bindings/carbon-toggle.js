// carbon_toggle(): TRUE or FALSE. update_carbon_toggle() sends the value as
// `toggled`. The element handling is in srcjs/controllers/, shared with the
// Dash package.
import { toggle } from "../controllers/simple.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.toggle", "cds-toggle[id]", toggle, { valueKey: "toggled" });
