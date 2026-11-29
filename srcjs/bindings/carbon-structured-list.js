// Single selection for carbon_structured_list(selection = "single"): the
// selected row's `selection-value`, its row_key, or its row number (as a
// number) when the list has no row_key (`data-row-key-type` "index"); null
// when no row is selected. The element handling is in
// srcjs/controllers/choices.js, shared with the Dash package.
// update_carbon_structured_list() sends the row as `selected`.
import { structuredList } from "../controllers/choices.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding(
    "carbon.structuredList",
    "cds-structured-list.carbonite-structured-list-input[id]",
    structuredList,
    { valueKey: "selected" }
);
