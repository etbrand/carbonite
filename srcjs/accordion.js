// Tell Shiny when an accordion item opens or closes.
//
// Closed items hide their content (see the accordion rule in carbonite.scss),
// and Shiny doesn't render outputs it thinks are hidden. Recent Shiny (1.14)
// notices visibility changes by itself, since it observes each output, but
// older versions only re-check on jQuery "shown"/"hidden" events, as
// Bootstrap tabs and collapses send.

export function notifyShiny(item) {
    const send = () => $(item).trigger(item.open ? "shown" : "hidden");

    // Carbon re-renders (showing the content) after `open` changes, so wait
    // for that; otherwise Shiny would still see the content as hidden.
    if (item.updateComplete?.then) {
        item.updateComplete.then(send);
    } else {
        send();
    }
}

document.addEventListener("cds-accordion-item-toggled", event => {
    if (event.target?.matches?.("cds-accordion-item")) {
        notifyShiny(event.target);
    }
});
