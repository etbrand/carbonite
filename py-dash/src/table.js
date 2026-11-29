// The DataTable's model: which columns, and which rows in which order, after
// search, sort and paging. The decisions themselves (Carbon's search rule,
// the sort order, the page) are the shared ones in srcjs/controllers/table.js,
// which the R package uses too.
import { pageWindow, rowMatches, sortRows } from "../../srcjs/controllers/table.js";

// A cell's text: empty for None
export const cellText = value => (value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value));

// A row key as a lookup key (keys may be numbers or strings)
export const keyId = key => JSON.stringify(key ?? null);

/**
 * The columns to show: DataTable's list of column dicts ({"id", "name",
 * "type", "sortable", "action", "action_label"}) picks and orders them; a
 * {key: heading} dict relabels the data's own columns; none shows the keys
 * of the rows.
 *
 * A column is numeric (sorted by value) with "type": "numeric", or when all
 * its values are numbers.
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
        const values = data.map(row => row?.[column.id]).filter(value => value != null);
        const numeric = column.type ? column.type === "numeric" : values.length > 0 && values.every(value => typeof value === "number");
        return {
            id: column.id,
            name: column.name ?? column.id,
            sortable: column.sortable ?? sortable,
            numeric,
            action: Boolean(column.action),
            action_label: column.action_label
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
        ? items.filter(item => rowMatches(columns.map(column => cellText(item.row?.[column.id])).join(" "), search, detailsText(item)))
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
                      const key = column.numeric ? (value == null || value === "" ? null : Number(value)) : cellText(value);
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
