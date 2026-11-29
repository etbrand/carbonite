import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataTable from "../src/components/DataTable.js";
import { tableColumns, tableModel } from "../src/table.js";

const h = React.createElement;
const PEOPLE = [
    { name: "Ann", age: 34, team: "Red" },
    { name: "Bob", age: 9, team: "Blue" },
    { name: "Cy", age: 110, team: "Red" },
    { name: "Dee", age: null, team: "Green" }
];

// Carbon isn't loaded: the tests stand in for it, setting what it would and
// firing its events
const fire = (el, type, detail) => {
    const event = new CustomEvent(type, { bubbles: true, composed: true, cancelable: true, detail });
    act(() => {
        el.dispatchEvent(event);
    });
    return event;
};
const settle = () => act(async () => {
    await Promise.resolve();
    await Promise.resolve();
});

const rows = container => [...container.querySelectorAll("cds-table-body > cds-table-row")];
const names = container => rows(container).map(row => row.querySelector("cds-table-cell").textContent);

describe("tableColumns", () => {
    it("takes DataTable's column dicts, a dict of headings, or the data's keys; numbers are numeric", () => {
        expect(tableColumns(PEOPLE, [{ id: "age", name: "Age" }, { id: "name", sortable: false, action: true }], true)).toEqual([
            { id: "age", name: "Age", sortable: true, numeric: true, action: false, action_label: undefined },
            { id: "name", name: "name", sortable: false, numeric: false, action: true, action_label: undefined }
        ]);
        expect(tableColumns(PEOPLE, { name: "Name" }, false).map(c => [c.id, c.name, c.numeric])).toEqual([
            ["name", "Name", false],
            ["age", "age", true],
            ["team", "team", false]
        ]);
        expect(tableColumns([{ code: "1" }], [{ id: "code", type: "numeric" }], false)[0].numeric).toBe(true);
    });
});

describe("tableModel", () => {
    const columns = tableColumns(PEOPLE, undefined, true);
    const model = options => tableModel({ data: PEOPLE, columns, ...options });
    const keys = items => items.map(item => item.key);

    it("sorts numbers by value with missing last, searches the text and text details, and pages", () => {
        expect(keys(model({ row_key: "name", sort_by: [{ column_id: "age", direction: "asc" }] }).rows)).toEqual(["Bob", "Ann", "Cy", "Dee"]);
        expect(keys(model({ row_key: "name", sort_by: [{ column_id: "age", direction: "desc" }] }).rows)).toEqual(["Cy", "Ann", "Bob", "Dee"]);
        expect(keys(model({ row_key: "name", search: "red" }).rows)).toEqual(["Ann", "Cy"]);
        expect(keys(model({ row_key: "name", search: "notes", row_details: { Bob: "Bob's notes", Cy: { props: {} } } }).rows)).toEqual(["Bob"]);

        const paged = model({ page_size: 3, page_current: 1 });
        expect([keys(paged.rows), keys(paged.matching), paged.page, paged.pages]).toEqual([[3], [0, 1, 2, 3], 1, 2]);
        // A page that doesn't exist: the last one
        expect(model({ page_size: 3, page_current: 7 }).page).toBe(1);
    });
});

describe("DataTable", () => {
    afterEach(() => {
        delete window.dash_component_api;
    });

    it("renders Carbon's table: title, toolbar, sortable headers, and the rows", () => {
        const { container } = render(DataTable, {
            id: "people",
            data: PEOPLE,
            columns: [{ id: "name", name: "Name" }, { id: "age", name: "Age" }, { id: "team", name: "Team", sortable: false }],
            title: "People",
            description: "Everyone",
            sortable: true,
            sort_by: [{ column_id: "age", direction: "desc" }],
            search: true,
            toolbar: h("button", { id: "add" }, "Add"),
            batch_actions: h("button", { id: "delete" }, "Delete"),
            size: "sm",
            setProps: vi.fn()
        });
        const table = container.querySelector("cds-table#people");

        expect(table.size).toBe("sm");
        expect(table.querySelector("cds-table-header-title").textContent).toBe("People");
        expect(table.querySelector("cds-table-header-description").textContent).toBe("Everyone");
        expect(table.querySelector("cds-table-toolbar-search").getAttribute("placeholder")).toBe("Filter table");
        expect(table.querySelector("cds-table-toolbar-content #add")).not.toBeNull();
        expect(table.querySelector("cds-table-batch-actions #delete")).not.toBeNull();
        expect(
            [...table.querySelectorAll("cds-table-header-cell")].map(cell => [cell.textContent, cell.hasAttribute("is-sortable"), cell.getAttribute("sort-direction")])
        ).toEqual([
            ["Name", true, "none"],
            ["Age", true, "descending"],
            ["Team", false, null]
        ]);
        expect(names(container)).toEqual(["Cy", "Ann", "Bob", "Dee"]);
        // None shows as an empty cell
        expect(rows(container)[3].querySelectorAll("cds-table-cell")[1].textContent).toBe("");
    });

    it("reports the user's sort instead of letting Carbon reorder the rows, and follows sort_by", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DataTable, { data: PEOPLE, sortable: true, setProps });
        const age = container.querySelectorAll("cds-table-header-cell")[1];
        const carbon = vi.fn();
        container.querySelector("cds-table").addEventListener("cds-table-header-cell-sort", carbon);

        const event = fire(age, "cds-table-header-cell-sort", { sortDirection: "ascending" });
        expect(event.defaultPrevented).toBe(true);
        expect(carbon).not.toHaveBeenCalled();
        expect(setProps).toHaveBeenCalledWith({ sort_by: [{ column_id: "age", direction: "asc" }] });

        rerender({ data: PEOPLE, sortable: true, sort_by: [{ column_id: "age", direction: "asc" }], setProps });
        expect(names(container)).toEqual(["Bob", "Ann", "Cy", "Dee"]);

        fire(age, "cds-table-header-cell-sort", { sortDirection: "none" });
        expect(setProps).toHaveBeenLastCalledWith({ sort_by: [] });
    });

    it("searches as the user types, back to the first page, without Carbon filtering", () => {
        const setProps = vi.fn();
        const { container } = render(DataTable, { data: PEOPLE, search: true, page_size: 2, page_current: 1, setProps });
        const carbon = vi.fn();
        container.querySelector("cds-table").addEventListener("cds-search-input", carbon);

        fire(container.querySelector("cds-table-toolbar-search"), "cds-search-input", { value: "RED" });
        expect(carbon).not.toHaveBeenCalled();
        expect(setProps).toHaveBeenCalledWith({ page_current: 0 });
        expect(names(container)).toEqual(["Ann", "Cy"]);
    });

    it("pages with Carbon's pagination, and reports the derived data", () => {
        const setProps = vi.fn();
        const { container, rerender } = render(DataTable, { id: "t", data: PEOPLE, page_size: 3, page_sizes: [3, 10], setProps });
        const pagination = container.querySelector("#t > cds-pagination");

        expect(names(container)).toEqual(["Ann", "Bob", "Cy"]);
        expect([pagination.page, pagination.pageSize, pagination.totalItems]).toEqual([1, 3, 4]);
        expect([...pagination.querySelectorAll("cds-select-item")].map(item => item.getAttribute("value"))).toEqual(["3", "10"]);
        expect(setProps).toHaveBeenCalledWith({ derived_virtual_data: PEOPLE, derived_viewport_data: PEOPLE.slice(0, 3) });

        fire(pagination, "cds-pagination-changed-current", { page: 2 });
        expect(setProps).toHaveBeenLastCalledWith({ page_current: 1 });
        fire(pagination, "cds-page-sizes-select-changed", { pageSize: 10, page: 1 });
        expect(setProps).toHaveBeenLastCalledWith({ page_size: 10, page_current: 0 });

        rerender({ id: "t", data: PEOPLE, page_size: 3, page_current: 1, setProps });
        expect(names(container)).toEqual(["Dee"]);

        // New data with fewer pages: back to the last one
        setProps.mockClear();
        rerender({ id: "t", data: PEOPLE.slice(0, 2), page_size: 3, page_current: 1, setProps });
        expect(setProps).toHaveBeenCalledWith(expect.objectContaining({ page_current: 0 }));
    });

    it("selects rows by key across pages, follows `selected`, and clears all on Cancel", async () => {
        const setProps = vi.fn();
        const props = { data: PEOPLE, selection: "multiple", row_key: "name", page_size: 2, batch_actions: h("button", null, "Delete"), setProps };
        const { container, rerender } = render(DataTable, { ...props, selected: ["Cy"] });

        expect(container.querySelector("cds-table").hasAttribute("is-selectable")).toBe(true);
        expect(rows(container).map(row => [row.getAttribute("selection-name"), row.selected])).toEqual([
            ['"Ann"', false],
            ['"Bob"', false]
        ]);

        // As Carbon does when Bob's checkbox is clicked
        rows(container)[1].selected = true;
        fire(rows(container)[1], "cds-table-row-selected");
        await settle();
        expect(setProps).toHaveBeenLastCalledWith({ selected: ["Bob", "Cy"] });

        rerender({ ...props, selected: ["Ann", "Cy"] });
        expect(rows(container).map(row => row.selected)).toEqual([true, false]);

        const carbon = vi.fn();
        container.querySelector("cds-table").addEventListener("cds-table-batch-actions-cancel-clicked", carbon);
        fire(container.querySelector("cds-table-batch-actions"), "cds-table-batch-actions-cancel-clicked");
        expect(carbon).not.toHaveBeenCalled();
        expect(setProps).toHaveBeenLastCalledWith({ selected: [] });
    });

    it("selects one row with single selection", async () => {
        const setProps = vi.fn();
        const { container } = render(DataTable, { data: PEOPLE, selection: "single", selected: [1], setProps });
        expect(container.querySelector("cds-table").hasAttribute("radio")).toBe(true);

        rows(container)[1].selected = false;
        rows(container)[2].selected = true;
        fire(rows(container)[2], "cds-table-row-selected");
        await settle();
        expect(setProps).toHaveBeenLastCalledWith({ selected: [2] });
    });

    it("expands rows with details, follows expanded_rows, and reports the user's", async () => {
        const setProps = vi.fn();
        const details = { Ann: "Ann's notes", Cy: h("p", { id: "cy-details" }, "Cy's notes") };
        const props = { data: PEOPLE, row_key: "name", row_details: details, setProps };
        const { container, rerender } = render(DataTable, { ...props, expanded_rows: ["Cy"] });
        const expandedRows = [...container.querySelectorAll("cds-table-expanded-row")];

        expect(container.querySelector("cds-table").hasAttribute("expandable")).toBe(true);
        expect(expandedRows.map(row => row.hasAttribute("data-empty"))).toEqual([false, true, false, true]);
        expect(container.querySelector("#cy-details").textContent).toBe("Cy's notes");
        expect(rows(container).map(row => Boolean(row.expanded))).toEqual([false, false, true, false]);

        rows(container)[0].expanded = true;
        fire(rows(container)[0], "cds-table-row-expando-toggled", { expanded: true });
        await settle();
        expect(setProps).toHaveBeenLastCalledWith({ expanded_rows: ["Ann", "Cy"] });

        rerender({ ...props, expanded_rows: [] });
        expect(rows(container).map(row => Boolean(row.expanded))).toEqual([false, false, false, false]);
    });

    it("reports action cells' clicks, counting them", () => {
        const setProps = vi.fn();
        const { container } = render(DataTable, {
            data: PEOPLE,
            row_key: "name",
            columns: [{ id: "name" }, { id: "team", action: true, action_label: "Open team" }],
            n_cell_clicks: 4,
            setProps
        });
        const button = rows(container)[1].querySelector("button.carbonite-cell-action");

        expect([button.textContent, button.dataset.column, button.getAttribute("aria-label")]).toEqual(["Blue", "team", "Open team: Blue"]);
        act(() => button.click());
        expect(setProps).toHaveBeenCalledWith({ cell_clicked: { row: "Bob", row_index: 1, column: "team" }, n_cell_clicks: 5 });
    });

    it("shows skeleton cells while a callback updates its data", () => {
        const useLoading = vi.fn(() => true);
        window.dash_component_api = { useDashContext: () => ({ useLoading }) };
        const { container } = render(DataTable, { data: PEOPLE, search: true, setProps: vi.fn() });

        expect(rows(container)[0].querySelector("cds-table-cell .cds--skeleton__text")).not.toBeNull();
        expect(container.querySelector("cds-table-toolbar").hasAttribute("inert")).toBe(true);
        // Only callbacks updating `data`
        const { filterFunc } = useLoading.mock.calls[0][0];
        expect([filterFunc({ property: "data" }), filterFunc({ property: "selected" })]).toEqual([true, false]);
    });
});
