// carbon_dropdown(): the chosen value, or "" with no choice. The element
// handling and value encoding are in srcjs/controllers/, shared with the
// Dash package.
import { dropdown } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.dropdown", "cds-dropdown[id]", dropdown, { emptyValue: "" });
