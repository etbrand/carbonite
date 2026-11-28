// carbon_select(): the chosen value, or "" with no choice (a placeholder).
// The element handling and value encoding are in srcjs/controllers/, shared
// with the Dash package.
import { select } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.select", "cds-select[id]", select, { emptyValue: "" });
