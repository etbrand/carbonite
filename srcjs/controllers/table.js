// The data table's logic, shared by the R package (which renders every row
// and arranges them in the page: table-sort.js, table-pagination.js) and the
// Dash wrapper (which renders the rows to show). The pure functions decide
// the order, the search matches and the page; syncCarbonSelection() brings
// Carbon's own selection UI in line with the rows.

// --------------------------------------------------------------- sorting

const missing = key => key === null || key === undefined || key === "" || (typeof key === "number" && Number.isNaN(key));

/**
 * The order of rows sorted by one column.
 *
 * @param {Array<{index: number, key: *}>} items Each row's position in the
 *   data and its sort key: a number for a numeric column, else text.
 * @param {string} direction "ascending", "descending", or "none" (data
 *   order).
 * @param {object} [options]
 * @param {boolean} [options.numeric] Whether the keys are numbers.
 * @param {Intl.Collator} [options.collator] How to compare text.
 * @returns {Array} The items, sorted: missing keys last in either direction,
 *   ties (and "none") in data order.
 */
export function sortRows(items, direction, { numeric = false, collator = new Intl.Collator() } = {}) {
    const factor = { ascending: 1, descending: -1 }[direction];

    return [...items].sort((a, b) => {
        if (factor) {
            const aMissing = missing(a.key);
            const bMissing = missing(b.key);
            if (aMissing !== bMissing) return aMissing ? 1 : -1;

            if (!aMissing) {
                const cmp = numeric ? a.key - b.key : collator.compare(String(a.key), String(b.key));
                if (cmp !== 0) return factor * cmp;
            }
        }
        return a.index - b.index;
    });
}

// ---------------------------------------------------------------- search

/**
 * Whether a row matches the search, as Carbon's table search decides: its
 * text, or failing that its details' text, contains the search text,
 * ignoring case. An empty search matches every row.
 *
 * @param {string} rowText The row's text.
 * @param {string} search The search text.
 * @param {string} [detailsText] The text of the row's details, if any.
 */
export function rowMatches(rowText, search, detailsText = "") {
    if (!search) return true;
    const wanted = String(search).toLowerCase();
    return String(rowText).trim().toLowerCase().includes(wanted) || String(detailsText).trim().toLowerCase().includes(wanted);
}

// ---------------------------------------------------------------- paging

/**
 * Which rows are on a page.
 *
 * @param {number} count How many rows there are (that match the search).
 * @param {number} page The page wanted, from 1 (clamped to the pages there
 *   are).
 * @param {number} pageSize Rows per page.
 * @returns {{page: number, pages: number, start: number, end: number}} The
 *   page shown, how many pages there are, and its rows' positions among
 *   the matching rows (`start` inclusive, `end` exclusive).
 */
export function pageWindow(count, page, pageSize) {
    const size = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 10;
    const pages = Math.max(1, Math.ceil(count / size));
    const shown = Math.min(Math.max(1, Math.floor(Number(page) || 1)), pages);
    const start = (shown - 1) * size;
    return { page: shown, pages, start, end: Math.min(start + size, count) };
}

// ------------------------------------------------------------- selection

function bodyRows(table) {
    return [...table.querySelectorAll(":scope > cds-table-body > cds-table-row")];
}

export function isRowSelected(row) {
    return typeof row.selected === "boolean" ? row.selected : row.hasAttribute("selected");
}

// Carbon sets `filtered` as a property and reflects it on its next render.
export function isFiltered(row) {
    return typeof row.filtered === "boolean" ? row.filtered : row.hasAttribute("filtered");
}

/**
 * Bring Carbon's own UI in line with the rows' `selected` state: the
 * single-select radios, the header select-all checkbox, the batch actions
 * bar, and Carbon's internal list (used when the user next clicks).
 *
 * @param {Element} table The `cds-table`.
 * @param {object} [options]
 * @param {number} [options.selectedCount] How many rows are selected in
 *   all: for a table whose rows aren't all in the page (Dash renders one
 *   page). Defaults to the selected rows in the page.
 */
export function syncCarbonSelection(table, { selectedCount } = {}) {
    const rows = bodyRows(table);
    const selected = rows.filter(isRowSelected);
    const count = selectedCount ?? selected.length;

    if ("_selectedRows" in table) table._selectedRows = selected;

    if (table.hasAttribute("radio")) {
        rows.forEach(row => {
            const radio = row.shadowRoot?.querySelector("cds-radio-button");
            if (radio) radio.checked = isRowSelected(row);
        });
    }

    // The header checkbox describes the rows the user can see: those that
    // match the search and, in a paginated table, are on the current page.
    const headerRow = table.querySelector("cds-table-head cds-table-header-row");
    const headerCheckbox = headerRow?.shadowRoot?.querySelector("cds-checkbox");
    if (headerCheckbox) {
        const visible = rows.filter(row => !isFiltered(row) && !row.hasAttribute("disabled") && !row.hasAttribute("data-page-hidden"));
        const visibleSelected = visible.filter(isRowSelected).length;
        headerRow.selected = visibleSelected > 0;
        headerCheckbox.checked = visibleSelected > 0;
        headerCheckbox.indeterminate = visibleSelected > 0 && visibleSelected < visible.length;
    }

    const batch = table.querySelector("cds-table-batch-actions");
    if (batch) {
        batch.selectedRowsCount = count;
        batch.active = count > 0;
    }

    const toolbarContent = table.querySelector("cds-table-toolbar-content");
    if (toolbarContent) toolbarContent.hasBatchActions = count > 0;
}

// Carbon's batch actions bar "Cancel": Carbon answers it by clicking the
// header's select-all checkbox, which only clears the selection when every
// selected row is on the current page (and matches the search). On another
// page it selects that page's rows instead. The packages stop Carbon's
// handler and clear the whole selection.
export const CANCEL_EVENT = "cds-table-batch-actions-cancel-clicked";

// Deselect every row in the page, and update Carbon's selection UI
export function clearRowSelection(table) {
    bodyRows(table).forEach(row => {
        row.selected = false;
        row.toggleAttribute("selected", false);
    });
    syncCarbonSelection(table);
}
