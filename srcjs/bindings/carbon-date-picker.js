// carbon_date_picker() / carbon_date_range_picker(): one date (or null), or
// [start, end] with null for a missing end, as "YYYY-MM-DD" strings of
// Shiny's "shiny.date" type, which R turns into Dates (like
// shiny::dateInput() / dateRangeInput()). The element handling (Carbon's
// "start/end" value, waiting for both ends of a range) is in
// srcjs/controllers/pickers.js, shared with the Dash package.
// update_carbon_date_picker() sends the value as Carbon's "start/end".
import { datePicker } from "../controllers/pickers.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.datePicker", "cds-date-picker[id]", datePicker, { type: "shiny.date" });
