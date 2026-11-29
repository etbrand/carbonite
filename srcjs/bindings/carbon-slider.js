// carbon_slider(): a number, or [start, end] for a range slider (Carbon's
// two-handle mode, set by its `value-upper`). The element handling is in
// srcjs/controllers/pickers.js, shared with the Dash package; dragging is
// debounced like shiny::sliderInput().
import { slider } from "../controllers/pickers.js";
import { registerControllerBinding } from "./controller-binding.js";

registerControllerBinding("carbon.slider", "cds-slider[id]", slider, {
    ratePolicy: { policy: "debounce", delay: 250 }
});
