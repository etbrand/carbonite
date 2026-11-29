// carbon_time_picker(): the time as a 24-hour "HH:MM" string, or null while
// the box is empty or doesn't hold a valid time. The element handling
// (parsing 12- and 24-hour text, AM/PM, marking an invalid time) is in
// srcjs/controllers/pickers.js, shared with the Dash package. Typing is
// debounced like shiny::textInput(); AM/PM changes go at once.
import { timePicker } from "../controllers/pickers.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.timePicker", "cds-time-picker[id]", timePicker, {
    ratePolicy: { policy: "debounce", delay: 250 }
});
