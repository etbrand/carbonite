// carbon_multiselect(): the chosen values, in the choices' order. The
// element handling and value encoding are in srcjs/controllers/, shared with
// the Dash package.
import { multiSelect } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.multiSelect", "cds-multi-select[id]", multiSelect);
