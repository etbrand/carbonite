// The DataTable's model: which columns, and which rows in which order, after
// search, sort and paging. The decisions themselves (Carbon's search rule,
// the sort order, the page) are the shared ones in srcjs/controllers/table.js,
// which the R package uses too.
import { pageWindow, rowMatches, sortRows } from "../../srcjs/controllers/table.js";
import { cellFormatter } from "./format.js";

// A Dash component in its JSON form ({type, namespace, props})
const isDry = value => value !== null && typeof value === "object" && typeof value.type === "string" && "namespace" in value && "props" in value;

// Cells can hold components: Dash renders each one in `data` (a DashWrapper
// element, holding the component's JSON as `_passedComponent`)
const isElement = value => value !== null && typeof value === "object" && value.$$typeof != null;

/** A cell's value as JSON: components rendered by Dash back to their JSON. */
export function plainValue(value) {
    if (Array.isArray(value)) return value.some(isElement) ? value.map(plainValue) : value;
    return isElement(value) ? (value.props?._passedComponent ?? null) : value;
}

/** A row as JSON, for the derived_* props (the row itself if it has no components). */
export function plainRow(row) {
    if (row === null || typeof row !== "object" || !Object.values(row).some(value => isElement(value) || (Array.isArray(value) && value.some(isElement)))) {
        return row;
    }
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, plainValue(value)]));
}

/** Whether a cell holds components (rendered as they are). */
export const hasComponents = value => isElement(value) || isDry(value) || (Array.isArray(value) && value.some(item => isElement(item) || isDry(item)));

// The text in a component (its children's, as the browser would show)
function componentText(value) {
    if (value == null || typeof value === "boolean") return "";
    if (Array.isArray(value)) return value.map(componentText).filter(Boolean).join(" ");
    if (isElement(value)) return componentText(value.props?._passedComponent);
    if (isDry(value)) return componentText(value.props?.children);
    return typeof value === "object" ? "" : String(value);
}

// A cell's text, for search and sorting: empty for None; a component's text
export const cellText = value =>
    value == null ? "" : hasComponents(value) ? componentText(value) : typeof value === "object" ? JSON.stringify(value) : String(value);

// A numeric column's sort key: numbers, and text read as its number
// ("$1,234.50" as 1234.5); null (sorted last) for anything else
export function numericKey(value) {
    if (typeof value === "number") return Number.isNaN(value) ? null : value;
    if (typeof value !== "string") return null;
    const digits = value.replace(/[^\d.eE+-]/g, "");
    const number = digits === "" ? NaN : Number(digits);
    return Number.isFinite(number) ? number : null;
}

/** What a cell shows: its value, through its column's format (not components). */
export const displayValue = (column, value) => (column.format && !hasComponents(value) ? column.format(value) : value);

// A row key as a lookup key (keys may be numbers or strings)
export const keyId = key => JSON.stringify(key ?? null);

/**
 * The columns to show: DataTable's list of column dicts ({"id", "name",
 * "type", "format", "sortable", "action", "action_label", "action_icon"})
 * picks and orders them; a {key: heading} dict relabels the data's own
 * columns; none shows the keys of the rows.
 *
 * A column is numeric (sorted by value) with "type": "numeric", or when all
 * its values are numbers. Cells holding components don't count.
 */
export function tableColumns(data, columns, sortable) {
    let list;
    if (Array.isArray(columns)) {
        list = columns.map(column => (column !== null && typeof column === "object" ? column : { id: column }));
    } else {
        const keys = [];
        for (const row of data) {
            for (const key of Object.keys(row ?? {})) {
                if (!keys.includes(key)) keys.push(key);
            }
        }
        list = keys.map(id => ({ id, name: columns?.[id] }));
    }

    return list.map(column => {
        const values = data.map(row => row?.[column.id]).filter(value => value != null && !hasComponents(value));
        const numeric = column.type ? column.type === "numeric" : values.length > 0 && values.every(value => typeof value === "number");
        return {
            id: column.id,
            name: column.name ?? column.id,
            sortable: column.sortable ?? sortable,
            numeric,
            format: cellFormatter(column.format),
            action: Boolean(column.action),
            action_label: column.action_label,
            action_icon: column.action_icon
        };
    });
}

const DIRECTIONS = { asc: "ascending", desc: "descending" };

/**
 * The rows after search and sort, and the page of them to show.
 *
 * @returns {{rows: Array, matching: Array, page: number, pages: number}}
 *   `rows`: the page's rows; `matching`: every row after search and sort;
 *   each as {row, index, key}. `page` counts from 0.
 */
export function tableModel({ data, columns, row_key, sort_by, search, row_details, page_size, page_current }) {
    const items = data.map((row, index) => ({ row, index, key: row_key == null ? index : row?.[row_key] }));

    // Details given as text are searched too, as Carbon's search does
    const detailsText = item => {
        const details = row_details?.[String(item.key)];
        return typeof details === "string" || typeof details === "number" ? String(details) : "";
    };
    const found = search
        ? items.filter(item => rowMatches(columns.map(column => cellText(displayValue(column, item.row?.[column.id]))).join(" "), search, detailsText(item)))
        : items;

    const sort = [].concat(sort_by ?? [])[0];
    const column = sort && columns.find(candidate => candidate.id === sort.column_id);
    const direction = (column && DIRECTIONS[sort.direction]) || "none";
    const matching =
        direction === "none"
            ? found
            : sortRows(
                  found.map(item => {
                      const value = item.row?.[column.id];
                      const key = column.numeric ? numericKey(value) : cellText(value);
                      return { index: item.index, key, item };
                  }),
                  direction,
                  { numeric: column.numeric }
              ).map(sorted => sorted.item);

    if (!page_size) {
        return { rows: matching, matching, page: 0, pages: 1 };
    }

    const window = pageWindow(matching.length, (page_current ?? 0) + 1, page_size);
    return { rows: matching.slice(window.start, window.end), matching, page: window.page - 1, pages: window.pages };
}
