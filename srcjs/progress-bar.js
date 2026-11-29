// update_carbon_progress_bar(): a progress bar isn't an input, so the
// server updates it with a custom message naming its element id. Shiny sends
// custom messages straight away, so the bar moves during a long computation.

import { setProgress } from "./controllers/feedback.js";

export function updateProgressBar(message) {
    const bar = document.getElementById(message?.id);
    if (!bar || !bar.matches("cds-progress-bar")) return false;

    const { id, ...properties } = message;
    setProgress(bar, properties);
    return true;
}

window.Shiny?.addCustomMessageHandler?.("carbonite-progress-bar", updateProgressBar);
