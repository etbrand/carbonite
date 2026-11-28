// carbon_number_input(): a number, or NULL while empty. The element
// handling (including Carbon's event order while typing) is in
// srcjs/controllers/, shared with the Dash package.
import { number } from "../controllers/simple.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.numberInput", "cds-number-input[id]", number);
