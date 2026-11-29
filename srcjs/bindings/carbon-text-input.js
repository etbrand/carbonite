// Also carbon_password_input() and carbon_textarea(): `cds-password-input`
// and `cds-textarea` extend Carbon's text input. The element handling is in
// srcjs/controllers/, shared with the Dash package.
import { text } from "../controllers/simple.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding(
    "carbon.textInput",
    "cds-text-input[id], cds-password-input[id], cds-textarea[id]",
    text
);
