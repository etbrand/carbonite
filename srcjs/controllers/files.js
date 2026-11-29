// The file uploader (cds-file-uploader, with a cds-file-uploader-button or a
// cds-file-uploader-drop-container): which files the user chose. Each
// package does its own thing with them (R hands them to Shiny's file input;
// Dash reads them in the browser, like dcc.Upload).

export const CHOOSE_EVENTS = ["cds-file-uploader-button-changed", "cds-file-uploader-drop-container-changed"];

// The files chosen in this event (Carbon has dropped those not matching
// `accept`). A drop can hold several files even when the chooser takes one:
// keep the first.
export function chosenFiles(event) {
    const files = Array.from(event.detail?.addedFiles ?? []);
    const chooser = event.target;
    const multiple = typeof chooser?.multiple === "boolean" ? chooser.multiple : chooser?.hasAttribute?.("multiple");
    return multiple ? files : files.slice(0, 1);
}

export const fileUploader = {
    // onFiles(files) each time the user chooses (or drops) files
    subscribe(el, onFiles) {
        const handler = event => {
            const files = chosenFiles(event);
            if (files.length) {
                onFiles(files);
            }
        };
        CHOOSE_EVENTS.forEach(type => el.addEventListener(type, handler));
        return () => CHOOSE_EVENTS.forEach(type => el.removeEventListener(type, handler));
    },
    // onRemove(item) when the user closes a file in the list
    onRemove(el, onRemove) {
        const handler = event => {
            if (event.target?.matches?.("cds-file-uploader-item")) {
                onRemove(event.target);
            }
        };
        el.addEventListener("cds-file-uploader-item-deleted", handler);
        return () => el.removeEventListener("cds-file-uploader-item-deleted", handler);
    }
};
