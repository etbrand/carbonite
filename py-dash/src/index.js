// The Dash bundle: the shared Carbon components, styles and fixes, plus the
// React wrappers Dash renders. Dash finds each component as
// window.dash_carbonite.<Name> (the IIFE's global, set in vite.config.js).
import "../../srcjs/core.js";
import Button from "./components/Button.js";
import TextInput from "./components/TextInput.js";

export { Button, TextInput };
