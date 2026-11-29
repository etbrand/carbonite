// carbon_checkbox_group(): the checked values, in the choices' order. The
// element handling and value encoding are in srcjs/controllers/, shared with
// the Dash package.
import { checkboxGroup } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.checkboxGroup", "cds-checkbox-group[id]", checkboxGroup);
