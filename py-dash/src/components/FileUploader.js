import React from "react";
import PropTypes from "prop-types";
import { fileUploader } from "../../../srcjs/controllers/files.js";
import { useProperties } from "../element.js";

const { createElement: h, useLayoutEffect, useRef, useState } = React;

// A file's contents as a base64 data URL, as dcc.Upload gives them
const readFile = file =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });

const formatSize = bytes => {
    const units = ["bytes", "KB", "MB", "GB"];
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
        size /= 1024;
        unit += 1;
    }
    return `${unit ? size.toFixed(size < 10 ? 1 : 0) : size} ${units[unit]}`;
};

/**
 * A Carbon file uploader: a button (or a drop area) for choosing files, and
 * a list of the chosen files. Like `dcc.Upload`, the files are read in the
 * browser and reported as `contents` (base64 data URLs: decode them in a
 * callback), `filename` and `last_modified`; with `multiple`, these are lists,
 * replaced by each new choice. The whole file passes through the callback,
 * so this suits files up to a few tens of MB. Set `contents` to None from a
 * callback to clear the list.
 */
export default function FileUploader({
    id,
    label,
    description,
    button_label,
    multiple = false,
    accept,
    drop_zone = false,
    button_kind = "primary",
    size = "md",
    disabled = false,
    max_size = -1,
    contents,
    filename,
    last_modified,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const [files, setFiles] = useState([]);
    const counter = useRef(0);
    const latest = useRef(null);
    latest.current = { multiple, max_size, setProps };

    useProperties(ref, { disabled });

    // Chosen files: listed at once, read, then reported
    useLayoutEffect(
        () =>
            fileUploader.subscribe(ref.current, async chosen => {
                const { multiple: several, max_size: limit, setProps: report } = latest.current;
                const listed = chosen.map(file => ({
                    key: (counter.current += 1),
                    file,
                    name: file.name,
                    tooBig: limit >= 0 && file.size > limit
                }));
                const accepted = listed.filter(item => !item.tooBig);
                const keys = new Set(accepted.map(item => item.key));
                // Update this choice's accepted files (if still listed)
                const update = changes => setFiles(current => current.map(item => (keys.has(item.key) ? { ...item, ...changes } : item)));

                setFiles(
                    listed.map(item =>
                        item.tooBig
                            ? { ...item, state: "edit", error: `The file is larger than ${formatSize(limit)}.` }
                            : { ...item, state: "uploading" }
                    )
                );
                if (!accepted.length) {
                    return;
                }

                try {
                    const read = await Promise.all(accepted.map(item => readFile(item.file)));
                    const one = values => (several ? values : values[0]);
                    report?.({
                        contents: one(read),
                        filename: one(accepted.map(item => item.name)),
                        last_modified: one(accepted.map(item => item.file.lastModified / 1000))
                    });
                    update({ state: "complete" });
                } catch (error) {
                    update({ state: "edit", error: `The file could not be read: ${error?.message ?? error}` });
                }
            }),
        []
    );

    // Closing a file that wasn't reported (too big, or unreadable) takes it
    // off the list
    useLayoutEffect(
        () =>
            fileUploader.onRemove(ref.current, item => {
                const key = Number(item.dataset.key);
                setFiles(current => current.filter(file => file.key !== key));
            }),
        []
    );

    // contents set to None by a callback: clear the list (as for dcc.Upload,
    // so the same file can be chosen again)
    const hadContents = useRef(contents != null);
    useLayoutEffect(() => {
        if (contents == null && hadContents.current) {
            setFiles([]);
        }
        hadContents.current = contents != null;
    }, [contents]);

    const acceptList = Array.isArray(accept) ? accept.join(",") : accept;
    const label_ = button_label ?? (drop_zone ? "Drag and drop files here or click to upload" : multiple ? "Add files" : "Add file");
    // React 18 sets custom elements' attributes as given: pass boolean
    // attributes only when true
    const flag = on => (on ? "" : undefined);

    return h(
        "cds-file-uploader",
        { id, ref, class: className, style, "label-title": label, "label-description": description },
        drop_zone
            ? h("cds-file-uploader-drop-container", { key: "chooser", accept: acceptList, multiple: flag(multiple), disabled: flag(disabled) }, label_)
            : h(
                  "cds-file-uploader-button",
                  { key: "chooser", accept: acceptList, multiple: flag(multiple), disabled: flag(disabled), "button-kind": button_kind, size },
                  label_
              ),
        files.map(item =>
            h(
                "cds-file-uploader-item",
                {
                    key: item.key,
                    "data-key": item.key,
                    state: item.state,
                    size,
                    invalid: flag(item.error),
                    "error-subject": item.error ? item.name : undefined,
                    "error-body": item.error
                },
                item.name
            )
        )
    );
}

FileUploader.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The uploader's heading.
     */
    label: PropTypes.string,

    /**
     * Text under the heading, e.g. the file types and size allowed.
     */
    description: PropTypes.string,

    /**
     * The button's (or drop area's) text. Defaults to "Add file", "Add
     * files", or for a drop area "Drag and drop files here or click to
     * upload".
     */
    button_label: PropTypes.string,

    /**
     * Whether several files can be chosen at once. `contents`, `filename`
     * and `last_modified` are then lists.
     */
    multiple: PropTypes.bool,

    /**
     * The file types to accept: extensions (".csv") and/or MIME types
     * ("text/csv", "image/*"), as a list or a comma-separated string. Other
     * files are ignored.
     */
    accept: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),

    /**
     * Whether to show a drop area for dragging files onto, instead of a
     * button.
     */
    drop_zone: PropTypes.bool,

    /**
     * Carbon's button style (not for a drop area).
     */
    button_kind: PropTypes.oneOf(["primary", "secondary", "tertiary", "ghost"]),

    /**
     * The button's and the listed files' size.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Whether files can't be chosen.
     */
    disabled: PropTypes.bool,

    /**
     * The largest file accepted, in bytes; -1 (the default) for no limit.
     * Bigger files are listed with an error, and not reported.
     */
    max_size: PropTypes.number,

    /**
     * The chosen files' contents, as base64 data URLs
     * ("data:text/csv;base64,..."): one, or a list with `multiple`. None
     * before any file is chosen.
     */
    contents: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),

    /**
     * The chosen files' names: one, or a list with `multiple`.
     */
    filename: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),

    /**
     * When the chosen files were last modified, in seconds since 1970: one,
     * or a list with `multiple`.
     */
    last_modified: PropTypes.oneOfType([PropTypes.number, PropTypes.arrayOf(PropTypes.number)]),

    /**
     * CSS classes for the file uploader element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the file uploader element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
