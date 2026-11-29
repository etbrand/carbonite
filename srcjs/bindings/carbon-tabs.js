// carbon_tabs(): the selected tab's value, as input$<input_id>. Carbon shows
// the tab's panel itself. The element handling is in
// srcjs/controllers/display.js, shared with the Dash package.
import { tabs } from "../controllers/display.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.tabs", "cds-tabs[id]", tabs);
