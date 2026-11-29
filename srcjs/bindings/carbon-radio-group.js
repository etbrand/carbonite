// carbon_radio_group(): the chosen value, or NULL with none. The element
// handling and value encoding are in srcjs/controllers/, shared with the
// Dash package.
import { radioGroup } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.radioGroup", "cds-radio-button-group[id]", radioGroup);
