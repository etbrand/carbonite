import React from "react";
import PropTypes from "prop-types";
import { structuredList } from "../../../srcjs/controllers/choices.js";
import { useController, useProperties } from "../element.js";
import { cellText, hasComponents } from "../table.js";

const { createElement: h, useId, useMemo, useRef } = React;

// The columns to show, as [key, heading] pairs: DataTable's list of
// {"id", "name"} picks and orders them; a {key: heading} dict relabels the
// data's own columns; none shows the keys of the first row.
export function listColumns(data, columns) {
    if (Array.isArray(columns)) {
        return columns.map(column => (typeof column === "object" ? [column.id, column.name ?? column.id] : [column, column]));
    }

    const keys = [];
    for (const row of data) {
        for (const key of Object.keys(row ?? {})) {
            if (!keys.includes(key)) keys.push(key);
        }
    }
    return keys.map(key => [key, columns?.[key] ?? key]);
}

// A cell: its components (e.g. a link), or its value as text (empty for None)
const cellContent = value => (hasComponents(value) ? value : cellText(value));

/**
 * A Carbon structured list: rows of data with column headings, lighter than
 * a table. With `selection="single"`, the user selects a row (with its radio
 * button, or the arrow keys), and `selected` is its key: its value in the
 * `row_key` column, or its index (from 0) without one. Cells can hold
 * components, e.g. `html.A` links.
 */
export default function StructuredList({
    id,
    data = [],
    columns,
    selection = "none",
    selected = null,
    row_key,
    condensed = false,
    flush = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const generated = useId();
    const selectable = selection === "single";
    const name = selectable ? id ?? `list${generated.replace(/:/g, "")}` : undefined;
    const shown = useMemo(() => listColumns(data, columns), [data, columns]);
    // Each row's key; the rows are valued by index (any type survives)
    const keys = useMemo(() => data.map((row, i) => (row_key == null ? i : row?.[row_key])), [data, row_key]);

    useProperties(ref, { condensed, flush: flush && !selectable });

    // Element handling: the shared controller in srcjs/controllers/choices.js
    useController(ref, structuredList, { value: selectable ? selected : null, setProps, values: keys, prop: "selected" });

    return h(
        "cds-structured-list",
        { id, ref, class: className, style, "selection-name": name },
        h(
            "cds-structured-list-head",
            null,
            h(
                "cds-structured-list-header-row",
                { "selection-name": name },
                shown.map(([key, heading]) => h("cds-structured-list-header-cell", { key }, heading))
            )
        ),
        h(
            "cds-structured-list-body",
            null,
            data.map((row, i) =>
                h(
                    "cds-structured-list-row",
                    { key: String(keys[i] ?? i), "selection-name": name, "selection-value": selectable ? String(i) : undefined },
                    shown.map(([key]) => h("cds-structured-list-cell", { key }, cellContent(row?.[key])))
                )
            )
        )
    );
}

StructuredList.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The rows, as a list of dicts (like `dash_table.DataTable`'s `data`, or
     * `df.to_dict("records")`). A cell can hold components, e.g.
     * `html.A("World Bank", href=...)`.
     */
    data: PropTypes.arrayOf(PropTypes.objectOf(PropTypes.oneOfType([PropTypes.node, PropTypes.any]))),

    /**
     * The columns' headings: a dict of {key: heading}, relabelling the data's
     * columns; or a list of {"id", "name"} dicts (as for `DataTable`),
     * showing those columns in that order. Defaults to the data's keys.
     */
    columns: PropTypes.oneOfType([
        PropTypes.objectOf(PropTypes.string),
        PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, name: PropTypes.string }))
    ]),

    /**
     * "single" to let the user select a row; "none" for a plain list.
     */
    selection: PropTypes.oneOf(["none", "single"]),

    /**
     * The selected row's key (its `row_key` value, or its index from 0), or
     * None. Set it from a callback to select a row.
     */
    selected: PropTypes.any,

    /**
     * The column whose values identify the rows (unique), for `selected`.
     * Without one, rows are identified by their index.
     */
    row_key: PropTypes.string,

    /**
     * Whether to use Carbon's condensed (less padded) rows.
     */
    condensed: PropTypes.bool,

    /**
     * Whether to remove the outer padding, aligning the text with content
     * around it (not with `selection`).
     */
    flush: PropTypes.bool,

    /**
     * CSS classes for the structured list element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the structured list element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
