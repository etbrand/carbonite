import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataTable from "../src/components/DataTable.js";
import { cellFormatter } from "../src/format.js";
import { cellText, numericKey, plainRow, tableColumns, tableModel } from "../src/table.js";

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
            { id: "age", name: "Age", sortable: true, numeric: true, format: null, action: false, action_label: undefined, action_icon: undefined },
            { id: "name", name: "name", sortable: false, numeric: false, format: null, action: true, action_label: undefined, action_icon: undefined }
        ]);
        expect(tableColumns(PEOPLE, { name: "Name" }, false).map(c => [c.id, c.name, c.numeric])).toEqual([
            ["name", "Name", false],
            ["age", "age", true],
            ["team", "team", false]
        ]);
        expect(tableColumns([{ code: "1" }], [{ id: "code", type: "numeric" }], false)[0].numeric).toBe(true);
    });
});

// A component in a cell as Dash renders it: a DashWrapper element holding
// the component's JSON
const DashWrapper = ({ _passedComponent: component }) => h("img", { src: component.props.src, alt: component.props.alt });
const dashComponent = (type, props) => h(DashWrapper, { _passedComponent: { type, namespace: "dash_html_components", props } });

describe("cellFormatter", () => {
    it("formats numbers as dash_table.Format does, and missing values as its nully", () => {
        expect(cellFormatter({ specifier: "$,.2f", locale: {}, nully: "", prefix: null })(1234.5)).toBe("$1,234.50");
        expect(cellFormatter({ specifier: ".1%" })(0.256)).toBe("25.6%");
        expect(cellFormatter({ specifier: ",.0f", locale: { group: " ", separate_4digits: false } })(1234)).toBe("1234");
        expect(cellFormatter({ specifier: ",.0f", locale: { group: " ", separate_4digits: false } })(12345)).toBe("12 345");
        expect(cellFormatter({ specifier: "$.1f", locale: { symbol: ["", " €"] } })(3)).toBe("3.0 €");
        expect(cellFormatter({ specifier: ".1f", prefix: 1000 })(25300)).toBe("25.3k");

        const nully = cellFormatter({ nully: "—", specifier: "" });
        expect([nully(null), nully(undefined), nully(NaN), nully(5), nully("text")]).toEqual(["—", "—", "—", 5, "text"]);
        expect(cellFormatter(null)).toBeNull();
    });
});

describe("cells holding components", () => {
    it("uses their text for search and sorting, and their JSON in derived data", () => {
        const tag = dashComponent("Tag", { children: ["Gold ", { type: "Span", namespace: "x", props: { children: "medal" } }] });
        expect(cellText(tag)).toBe("Gold  medal");
        expect(cellText(dashComponent("Img", { src: "fr.png" }))).toBe("");

        const row = { country: "France", flag: dashComponent("Img", { src: "fr.png" }) };
        expect(plainRow(row)).toEqual({ country: "France", flag: { type: "Img", namespace: "dash_html_components", props: { src: "fr.png" } } });
        const plain = { country: "Chad" };
        expect(plainRow(plain)).toBe(plain);
    });

    it("reads text in numeric columns as its number", () => {
        expect([numericKey(3), numericKey("$1,234.50"), numericKey("12%"), numericKey("—"), numericKey(""), numericKey(null)]).toEqual([3, 1234.5, 12, null, null, null]);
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

    it("sorts formatted text in a numeric column by its number, and searches what cells show", () => {
        const data = [{ id: 1, price: "$1,200" }, { id: 2, price: "$95" }, { id: 3, price: "n/a" }];
        const numeric = tableColumns(data, [{ id: "price", type: "numeric" }], true);
        expect(keys(tableModel({ data, columns: numeric, row_key: "id", sort_by: [{ column_id: "price", direction: "asc" }] }).rows)).toEqual([2, 1, 3]);

        const formatted = tableColumns(PEOPLE, [{ id: "name" }, { id: "age", format: { specifier: ".1f", nully: "unknown" } }], true);
        expect(keys(tableModel({ data: PEOPLE, columns: formatted, row_key: "name", search: "34.0" }).rows)).toEqual(["Ann"]);
        expect(keys(tableModel({ data: PEOPLE, columns: formatted, row_key: "name", search: "unknown" }).rows)).toEqual(["Dee"]);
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

    it("gives the header row and every row the table's size", () => {
        const { container } = render(DataTable, { data: PEOPLE, size: "sm", setProps: vi.fn() });
        expect(container.querySelector("cds-table-header-row").getAttribute("size")).toBe("sm");
        expect(rows(container).map(row => row.getAttribute("size"))).toEqual(["sm", "sm", "sm", "sm"]);
    });

    it("formats cells by their column's format, showing nully for missing values", () => {
        const { container } = render(DataTable, {
            data: PEOPLE,
            columns: [{ id: "name" }, { id: "age", format: { specifier: "$,.2f", nully: "—" } }],
            setProps: vi.fn()
        });
        expect(rows(container).map(row => row.querySelectorAll("cds-table-cell")[1].textContent)).toEqual(["$34.00", "$9.00", "$110.00", "—"]);
    });

    it("renders components in cells, reporting derived data as JSON", () => {
        const setProps = vi.fn();
        const data = [{ country: "France", flag: dashComponent("Img", { src: "fr.png", alt: "Flag of France" }) }];
        const { container } = render(DataTable, { data, setProps });

        const image = rows(container)[0].querySelectorAll("cds-table-cell")[1].querySelector("img");
        expect([image.getAttribute("src"), image.getAttribute("alt")]).toEqual(["fr.png", "Flag of France"]);
        const json = [{ country: "France", flag: { type: "Img", namespace: "dash_html_components", props: { src: "fr.png", alt: "Flag of France" } } }];
        expect(setProps).toHaveBeenCalledWith({ derived_virtual_data: json, derived_viewport_data: json });
    });

    it("shows action cells with an icon as their value and an icon button", () => {
        const setProps = vi.fn();
        const icon = { view_box: "0 0 32 32", svg: "<path d=\"M0 0\"/>", size: 16 };
        const { container } = render(DataTable, {
            data: PEOPLE,
            row_key: "name",
            columns: [{ id: "name", action: true, action_icon: icon, action_label: "Open profile" }],
            setProps
        });
        const cell = rows(container)[0].querySelector("cds-table-cell > .carbonite-cell-with-action");
        const button = cell.querySelector("button.carbonite-cell-action--icon");

        expect(cell.firstElementChild.textContent).toBe("Ann");
        expect([button.getAttribute("aria-label"), button.getAttribute("title"), button.dataset.column]).toEqual(["Open profile: Ann", "Open profile", "name"]);
        expect(button.querySelector("svg").getAttribute("viewBox")).toBe("0 0 32 32");
        act(() => button.click());
        expect(setProps).toHaveBeenCalledWith({ cell_clicked: { row: "Ann", row_index: 0, column: "name" }, n_cell_clicks: 1 });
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
