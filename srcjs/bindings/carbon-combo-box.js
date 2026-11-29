// carbon_combobox(): the chosen value, or "" with no choice. The element
// handling (including clearing by deleting the text) and value encoding are
// in srcjs/controllers/, shared with the Dash package.
import { comboBox } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.comboBox", "cds-combo-box[id]", comboBox, { emptyValue: "" });
