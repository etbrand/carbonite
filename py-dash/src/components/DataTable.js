import React from "react";
import PropTypes from "prop-types";
import { CANCEL_EVENT, isRowSelected, syncCarbonSelection } from "../../../srcjs/controllers/table.js";
import { sameValue } from "../../../srcjs/controllers/options.js";
import { useProperties } from "../element.js";
import { renderIcon } from "../icon.js";
import { cellText, displayValue, hasComponents, keyId, plainRow, tableColumns, tableModel } from "../table.js";

const { createElement: h, useLayoutEffect, useMemo, useRef, useState } = React;

const SORT_DIRECTIONS = { ascending: "asc", descending: "desc" };
const ROWS = ":scope > cds-table-body > cds-table-row";

// Whether Dash is running a callback that updates this table's `data`
// (Dash's component API; none outside Dash, e.g. in the unit tests)
function useDataLoading() {
    const context = window.dash_component_api?.useDashContext?.();
    return context?.useLoading ? context.useLoading({ filterFunc: loading => loading.property === "data" }) : false;
}

/**
 * A Carbon data table. Like `dash_table.DataTable`, it takes `data` (a list
 * of dicts, e.g. `df.to_dict("records")`) and `columns`, and sorts, searches
 * and pages the rows in the browser: `sort_by`, `page_current` and
 * `page_size` follow the user, and `derived_virtual_data` and
 * `derived_viewport_data` hold the rows after search and sort, and the page
 * shown.
 *
 * Unlike `DataTable`, rows are selected by key: with `selection`,
 * `selected` lists the selected rows' `row_key` values (or indices from 0),
 * so the selection survives sorting, paging and new data. `row_details`
 * gives rows content to expand, and columns with `"action": True` are
 * buttons whose clicks set `cell_clicked`.
 *
 * Cells can hold components (e.g. `html.Img`, `dc.Tag`), and a column's
 * `format` (a `dash_table.Format`) formats its numbers.
 */
export default function DataTable({
    id,
    data = [],
    columns,
    title,
    description,
    size = "md",
    sortable = false,
    sort_by = [],
    search = false,
    search_placeholder = "Filter table",
    toolbar,
    batch_actions,
    selection = "none",
    selected = [],
    row_key,
    page_size,
    page_sizes = [10, 25, 50, 100],
    page_current = 0,
    row_details,
    expanded_rows = [],
    cell_clicked,
    n_cell_clicks = 0,
    derived_virtual_data,
    derived_viewport_data,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const paginationRef = useRef(null);
    const [searchText, setSearchText] = useState("");
    const loading = useDataLoading();

    const shown = useMemo(() => tableColumns(data, columns, sortable), [data, columns, sortable]);
    const model = useMemo(
        () => tableModel({ data, columns: shown, row_key, sort_by, search: searchText, row_details, page_size, page_current }),
        [data, shown, row_key, sort_by, searchText, row_details, page_size, page_current]
    );
    const selectable = selection === "single" || selection === "multiple";
    const hasDetails = row_details != null && Object.keys(row_details).length > 0;
    const selectedIds = new Set([].concat(selected ?? []).map(keyId));
    const expandedIds = new Set([].concat(expanded_rows ?? []).map(keyId));
    const toolbarSize = size === "xs" || size === "sm" ? size : "lg";

    useProperties(ref, { size });

    // The latest props and model, for the event listeners
    const latest = useRef(null);
    latest.current = { model, data, row_key, selection, selected, expanded_rows, n_cell_clicks, setProps };

    // The rows' keys in the page, from their data index
    const keyOf = row => {
        const { data: rows, row_key: rowKey } = latest.current;
        const index = Number(row.dataset.rowIndex);
        return rowKey == null ? index : rows[index]?.[rowKey];
    };

    // A set of keys after the user changed those on this page: the keys
    // elsewhere kept, then those on the page that `isOn`, in data order
    const merge = (previous, isOn) => {
        const rows = [...ref.current.querySelectorAll(ROWS)];
        const onPage = new Set(rows.map(row => keyId(keyOf(row))));
        const order = new Map(latest.current.data.map((row, index) => [keyId(latest.current.row_key == null ? index : row?.[latest.current.row_key]), index]));
        const keys = [...[].concat(previous ?? []).filter(key => !onPage.has(keyId(key))), ...rows.filter(isOn).map(keyOf)];
        return keys.sort((a, b) => (order.get(keyId(a)) ?? 0) - (order.get(keyId(b)) ?? 0));
    };

    // The user's sorting, search, selection and expanding. Carbon would
    // reorder and filter the rows in the page itself: stop it, and render
    // them (capture listeners on the table run before Carbon's own).
    useLayoutEffect(() => {
        const table = ref.current;
        const report = props => latest.current.setProps?.(props);

        // Cancelled, the header keeps its direction (rendered from sort_by)
        const sort = event => {
            event.preventDefault();
            event.stopPropagation();
            const direction = SORT_DIRECTIONS[event.detail?.sortDirection];
            report({ sort_by: direction ? [{ column_id: event.target.dataset.columnId, direction }] : [] });
        };
        const searched = event => {
            event.stopPropagation();
            setSearchText(event.detail?.value ?? "");
            if (latest.current.model.page !== 0) report({ page_current: 0 });
        };
        // Carbon has updated the rows; their `selected` is set a moment later
        const selectionChanged = () =>
            Promise.resolve().then(() => {
                const { selection: mode, selected: previous } = latest.current;
                const keys = merge(mode === "single" ? [] : previous, isRowSelected);
                if (!sameValue(keys, [].concat(previous ?? []))) report({ selected: keys });
            });
        const expandChanged = () =>
            Promise.resolve().then(() => {
                const keys = merge(latest.current.expanded_rows, row => Boolean(row.expanded));
                if (!sameValue(keys, [].concat(latest.current.expanded_rows ?? []))) report({ expanded_rows: keys });
            });

        // The batch bar's Cancel: every row, on every page (Carbon only
        // clears the page, and only if all of the selection is on it)
        const cancel = event => {
            event.stopPropagation();
            if ([].concat(latest.current.selected ?? []).length) report({ selected: [] });
        };

        const listeners = [
            ["cds-table-header-cell-sort", sort, true],
            [CANCEL_EVENT, cancel, true],
            ["cds-search-input", searched, true],
            ["cds-table-row-selected", selectionChanged, false],
            ["cds-table-row-all-selected", selectionChanged, false],
            ["cds-table-row-expando-toggled", expandChanged, false]
        ];
        listeners.forEach(([type, handler, capture]) => table.addEventListener(type, handler, capture));
        return () => listeners.forEach(([type, handler, capture]) => table.removeEventListener(type, handler, capture));
    }, []);

    // Paging and the page size
    useLayoutEffect(() => {
        const pagination = paginationRef.current;
        if (!pagination) return undefined;

        const changedPage = event => latest.current.setProps?.({ page_current: Math.max(0, (event.detail?.page ?? 1) - 1) });
        const changedSize = event => latest.current.setProps?.({ page_size: Number(event.detail?.pageSize), page_current: 0 });
        pagination.addEventListener("cds-pagination-changed-current", changedPage);
        pagination.addEventListener("cds-page-sizes-select-changed", changedSize);
        return () => {
            pagination.removeEventListener("cds-pagination-changed-current", changedPage);
            pagination.removeEventListener("cds-page-sizes-select-changed", changedSize);
        };
    }, [Boolean(page_size)]);

    // After each render: the rows' selection and expansion from the props,
    // Carbon's selection UI, and the pagination's state
    useLayoutEffect(() => {
        const table = ref.current;
        const rows = [...table.querySelectorAll(ROWS)];
        rows.forEach(row => {
            const id = keyId(keyOf(row));
            if (selectable) {
                const on = selectedIds.has(id);
                row.selected = on;
                row.toggleAttribute("selected", on);
            }
            if (hasDetails && Boolean(row.expanded) !== expandedIds.has(id)) {
                row.expanded = expandedIds.has(id);
            }
        });
        if (selectable) {
            Promise.all([table, ...rows].map(el => el.updateComplete ?? Promise.resolve())).then(() =>
                syncCarbonSelection(table, { selectedCount: selectedIds.size })
            );
        }

        const pagination = paginationRef.current;
        if (pagination) {
            pagination.pageSize = page_size;
            pagination.totalItems = model.matching.length;
            pagination.page = model.page + 1;
        }
    });

    // What the user sees, for callbacks (as DataTable's derived_* props); and
    // a page that no longer exists after new data
    useLayoutEffect(() => {
        // As JSON: cells holding components hold their JSON again
        const virtual = model.matching.map(item => plainRow(item.row));
        const viewport = model.rows.map(item => plainRow(item.row));
        const changes = {};
        if (!sameValue(virtual, derived_virtual_data)) changes.derived_virtual_data = virtual;
        if (!sameValue(viewport, derived_viewport_data)) changes.derived_viewport_data = viewport;
        if (page_size && model.page !== page_current) changes.page_current = model.page;
        if (Object.keys(changes).length) setProps?.(changes);
    }, [model]);

    const clickCell = (item, column) =>
        setProps?.({
            cell_clicked: { row: item.key, row_index: item.index, column: column.id },
            n_cell_clicks: (latest.current.n_cell_clicks ?? 0) + 1
        });

    const cell = (item, column) => {
        if (loading) return h("span", { className: "cds--skeleton__text" });
        const value = item.row?.[column.id];
        // Components as they are; anything else as text, through the format
        const text = cellText(displayValue(column, value));
        const content = hasComponents(value) ? value : text;
        if (!column.action) return content;

        const button = (className, attributes, children) =>
            h("button", { type: "button", className, "data-column": column.id, onClick: () => clickCell(item, column), ...attributes }, children);
        if (column.action_icon) {
            // The content, then an icon-only button (as the R package's action_icon)
            const label = column.action_label ?? "";
            return h(
                "span",
                { className: "carbonite-cell-with-action" },
                h("span", null, content),
                button(
                    "carbonite-cell-action carbonite-cell-action--icon",
                    { title: label || undefined, "aria-label": text ? (label ? `${label}: ${text}` : text) : label || undefined },
                    renderIcon(column.action_icon)
                )
            );
        }
        return button("carbonite-cell-action", { "aria-label": column.action_label ? `${column.action_label}: ${text}` : undefined }, content);
    };

    const sortOf = column => {
        const sort = [].concat(sort_by ?? [])[0];
        if (!sort || sort.column_id !== column.id) return "none";
        return { asc: "ascending", desc: "descending" }[sort.direction] ?? "none";
    };

    const hasToolbar = search || toolbar != null || batch_actions != null;
    // React 18 sets custom elements' attributes as given: pass boolean
    // attributes only when true
    const flag = on => (on ? "" : undefined);

    const table = h(
        "cds-table",
        {
            ref,
            class: page_size ? undefined : className,
            style: page_size ? undefined : style,
            id: page_size ? undefined : id,
            "is-selectable": flag(selectable),
            radio: flag(selection === "single"),
            expandable: flag(hasDetails),
            "data-loading": flag(loading)
        },
        title == null ? null : h("cds-table-header-title", { slot: "title" }, title),
        description == null ? null : h("cds-table-header-description", { slot: "description" }, description),
        hasToolbar
            ? h(
                  "cds-table-toolbar",
                  { slot: "toolbar", size: toolbarSize, inert: flag(loading) },
                  batch_actions == null ? null : h("cds-table-batch-actions", null, batch_actions),
                  h(
                      "cds-table-toolbar-content",
                      { size: toolbarSize },
                      search ? h("cds-table-toolbar-search", { persistent: "", placeholder: search_placeholder, size: toolbarSize }) : null,
                      toolbar
                  )
              )
            : null,
        h(
            "cds-table-head",
            null,
            h(
                "cds-table-header-row",
                { size, "selection-name": selectable ? "header" : undefined, expandable: flag(hasDetails) },
                shown.map(column =>
                    h(
                        "cds-table-header-cell",
                        {
                            key: column.id,
                            "data-column-id": column.id,
                            "is-sortable": flag(column.sortable),
                            "sort-direction": column.sortable ? sortOf(column) : undefined
                        },
                        column.name
                    )
                )
            )
        ),
        h(
            "cds-table-body",
            null,
            model.rows.flatMap(item => {
                const details = row_details?.[String(item.key)];
                const empty = details == null || details === "";
                return [
                    h(
                        "cds-table-row",
                        {
                            key: `row-${keyId(item.key)}`,
                            // Each row's height (as the R package's markup): the
                            // table passes its size only to the rows it has
                            // when the size is set
                            size,
                            "data-row-index": item.index,
                            "selection-name": selectable ? keyId(item.key) : undefined,
                            expandable: flag(hasDetails)
                        },
                        shown.map(column => h("cds-table-cell", { key: column.id }, cell(item, column)))
                    ),
                    hasDetails
                        ? h(
                              "cds-table-expanded-row",
                              { key: `details-${keyId(item.key)}`, "data-empty": flag(empty) },
                              empty ? null : loading ? h("span", { className: "cds--skeleton__text" }) : details
                          )
                        : null
                ];
            })
        )
    );

    if (!page_size) {
        return table;
    }

    const sizes = [...new Set([...page_sizes, page_size])].sort((a, b) => a - b);
    return h(
        "div",
        { id, className: ["carbonite-data-table", className].filter(Boolean).join(" "), style },
        table,
        h(
            "cds-pagination",
            { ref: paginationRef, size: size === "xs" || size === "sm" ? "sm" : size === "md" ? "md" : "lg" },
            sizes.map(n => h("cds-select-item", { key: n, value: String(n) }, String(n)))
        )
    );
}

DataTable.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The rows, as a list of dicts (as for `dash_table.DataTable`, e.g.
     * `df.to_dict("records")`). A cell can hold components, e.g.
     * `html.Img(src=..., alt=...)` or `dc.Tag(...)`: search and sorting use
     * their text.
     */
    data: PropTypes.arrayOf(PropTypes.objectOf(PropTypes.oneOfType([PropTypes.node, PropTypes.any]))),

    /**
     * The columns: a list of dicts (as for `DataTable`) with `id` and
     * optionally `name` (the heading), `type` ("numeric" sorts by value;
     * columns of numbers are numeric anyway, and text in a numeric column
     * sorts by the number in it), `format` (as for `DataTable`: a
     * `dash_table.Format`, e.g. `FormatTemplate.money(2)` or
     * `Format(precision=1, scheme=Scheme.fixed)`; its `nully` is shown for
     * missing values), `sortable`, `action` (each cell is a button; clicks
     * set `cell_clicked`), `action_icon` (with `action`: the cell shows its
     * value and a button with this icon, from `dash_carbonite.icon()`) and
     * `action_label` (what the buttons do, for screen readers and, with an
     * icon, as its tooltip), showing those columns in that order; or a dict
     * of {key: heading}, relabelling the data's columns. Defaults to the
     * data's keys.
     */
    columns: PropTypes.oneOfType([
        PropTypes.objectOf(PropTypes.string),
        PropTypes.arrayOf(
            PropTypes.shape({
                id: PropTypes.string.isRequired,
                name: PropTypes.string,
                type: PropTypes.oneOf(["numeric", "text"]),
                format: PropTypes.shape({
                    specifier: PropTypes.string,
                    prefix: PropTypes.number,
                    locale: PropTypes.object,
                    nully: PropTypes.any
                }),
                sortable: PropTypes.bool,
                action: PropTypes.bool,
                action_label: PropTypes.string,
                action_icon: PropTypes.shape({
                    view_box: PropTypes.string,
                    svg: PropTypes.string,
                    size: PropTypes.number
                })
            })
        )
    ]),

    /**
     * A title above the table.
     */
    title: PropTypes.node,

    /**
     * A description under the title.
     */
    description: PropTypes.node,

    /**
     * The rows' height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg", "xl"]),

    /**
     * Whether columns can be sorted (each column's `sortable` overrides it).
     */
    sortable: PropTypes.bool,

    /**
     * The sort, as for `DataTable`: `[{"column_id": ..., "direction": "asc"
     * or "desc"}]`, or `[]` for data order. Follows the user; set it from a
     * callback to sort.
     */
    sort_by: PropTypes.arrayOf(
        PropTypes.shape({
            column_id: PropTypes.string,
            direction: PropTypes.oneOf(["asc", "desc"])
        })
    ),

    /**
     * Whether the toolbar has a search box, which shows only the rows whose
     * text (or details, when given as text) contains the search, ignoring
     * case.
     */
    search: PropTypes.bool,

    /**
     * Text shown in the empty search box.
     */
    search_placeholder: PropTypes.string,

    /**
     * Controls on the right of the toolbar, e.g. `Button`s.
     */
    toolbar: PropTypes.node,

    /**
     * Controls shown in place of the toolbar while rows are selected, e.g. a
     * "Delete" `Button`: its callback reads `selected`.
     */
    batch_actions: PropTypes.node,

    /**
     * Row selection: "none", "single" (radio buttons) or "multiple"
     * (checkboxes, and one in the header for the rows shown).
     */
    selection: PropTypes.oneOf(["none", "single", "multiple"]),

    /**
     * The selected rows' keys (their `row_key` values, or indices from 0),
     * in data order: `[]` for none. Set it from a callback to select rows.
     */
    selected: PropTypes.array,

    /**
     * The column whose values identify the rows (unique), for `selected`,
     * `expanded_rows`, `row_details` and `cell_clicked`. Without one, rows are
     * identified by their index in `data`.
     */
    row_key: PropTypes.string,

    /**
     * Rows per page, with Carbon's pagination bar below the table; None (the
     * default) shows every row. Follows the user's choice.
     */
    page_size: PropTypes.number,

    /**
     * The page sizes the pagination bar offers.
     */
    page_sizes: PropTypes.arrayOf(PropTypes.number),

    /**
     * The page shown, from 0. Follows the user; set it from a callback to
     * change page.
     */
    page_current: PropTypes.number,

    /**
     * Content for rows to expand to, as a dict of {row key: content}: text,
     * or any Dash components. Rows without an entry can't be expanded. A
     * callback on `expanded_rows` can fill it in as rows are opened.
     */
    row_details: PropTypes.objectOf(PropTypes.node),

    /**
     * The expanded rows' keys. Follows the user; set it from a callback to
     * expand rows.
     */
    expanded_rows: PropTypes.array,

    /**
     * The action cell clicked last: `{"row": its row's key, "row_index": its
     * index in data, "column": its column's id}`.
     */
    cell_clicked: PropTypes.object,

    /**
     * The number of clicks on action cells: use `Input(id, "n_cell_clicks")`
     * with `State(id, "cell_clicked")` to run a callback for every click.
     */
    n_cell_clicks: PropTypes.number,

    /**
     * The rows after search and sort (read-only, as for `DataTable`).
     */
    derived_virtual_data: PropTypes.arrayOf(PropTypes.object),

    /**
     * The rows on the page shown (read-only, as for `DataTable`).
     */
    derived_viewport_data: PropTypes.arrayOf(PropTypes.object),

    /**
     * CSS classes for the table (or, with pages, for the div around the table
     * and its pagination bar).
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the table (or the div around it).
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
