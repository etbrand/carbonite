// carbon_content_switcher(): the selected option's value. The element
// handling is in srcjs/controllers/display.js, shared with the Dash package.
//
// Shiny doesn't render outputs it thinks are hidden. Recent Shiny notices
// panels being shown by itself; older versions only re-check on jQuery
// "shown"/"hidden" events, so send those too (as for accordions).
import { contentSwitcher, switcherPanel } from "../controllers/display.js";
import { registerControllerBinding } from "./controller-binding.js";

const items = el => [...el.querySelectorAll(":scope > cds-content-switcher-item")];

export function notifyPanels(el) {
    const send = () =>
        items(el).forEach(item => {
            const panel = switcherPanel(item);
            if (panel) $(panel).trigger(panel.hidden ? "hidden" : "shown");
        });

    // Carbon toggles `hidden` as the options re-render
    Promise.all(items(el).map(item => item.updateComplete ?? Promise.resolve())).then(send);
}

registerControllerBinding("carbon.contentSwitcher", "cds-content-switcher[id]", {
    ...contentSwitcher,
    write(el, value) {
        contentSwitcher.write(el, value);
        notifyPanels(el);
    },
    subscribe: (el, onChange) =>
        contentSwitcher.subscribe(el, () => {
            notifyPanels(el);
            onChange();
        })
});
