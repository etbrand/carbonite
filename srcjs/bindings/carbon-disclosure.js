// carbon_expandable_tile() and carbon_accordion_item() with an `id`:
// input$<id> is TRUE while the tile is expanded / the item is open. The
// element handling is in srcjs/controllers/display.js, shared with the Dash
// package. (accordion.js separately tells Shiny when an item's content is
// shown, so outputs in it render.)
import { accordionItem, expandableTile } from "../controllers/display.js";
import { registerControllerBinding } from "./controller-binding.js";

// update_carbon_expandable_tile() sends the state as `expanded`
registerControllerBinding("carbon.expandableTile", "cds-expandable-tile[id]", expandableTile, { valueKey: "expanded" });

// update_carbon_accordion_item() sends the state as `open`
registerControllerBinding("carbon.accordionItem", "cds-accordion-item[id]", accordionItem, { valueKey: "open" });
