// Carbon bug in `cds-file-uploader-button` and
// `cds-file-uploader-drop-container`: they drop the chosen (or dropped) files
// that don't match `accept`, but compare each file's type and extension with
// the accepted entries exactly. So a wildcard type ("image/*") matches no
// file, and an extension matches only in the same case (".jpg" rejects
// "photo.JPG"), and the files silently disappear. Match as a native
// <input accept> does: types case-insensitively, "type/*" by its type, and
// extensions case-insensitively.

// Whether a file ({name, type}) matches an `accept` string
export function accepts(accept, { name = "", type = "" }) {
    const entries = String(accept ?? "")
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(entry => entry.toLowerCase());
    if (!entries.length) return true;

    const fileName = name.toLowerCase();
    const fileType = type.toLowerCase();

    return entries.some(entry => {
        if (entry.startsWith(".")) return fileName.endsWith(entry);
        if (entry.endsWith("/*")) return fileType.startsWith(entry.slice(0, -1));
        return fileType === entry;
    });
}

export function patchAccept(Chooser) {
    if (!Chooser || Chooser.prototype._carbonitePatched) return;

    const { _getFiles: getFiles } = Chooser.prototype;

    Chooser.prototype._getFiles = function (event, ...rest) {
        // Carbon's own filter only applies to these events; take its files
        // unfiltered and filter them here
        if (!this.accept || !/^(change|drop)$/.test(event?.type)) {
            return getFiles.call(this, event, ...rest);
        }

        const accept = this.accept;
        this.accept = "";
        try {
            return getFiles.call(this, event, ...rest).filter(file => accepts(accept, file));
        } finally {
            this.accept = accept;
        }
    };
    Chooser.prototype._carbonitePatched = true;
}

// Patch as soon as each is defined (see accordion.js for why synchronously)
["cds-file-uploader-button", "cds-file-uploader-drop-container"].forEach(name => {
    const Chooser = customElements.get(name);
    if (Chooser) {
        patchAccept(Chooser);
    } else {
        customElements.whenDefined(name).then(() => patchAccept(customElements.get(name)));
    }
});
