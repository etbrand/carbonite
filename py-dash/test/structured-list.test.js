import React from "react";
import { describe, expect, it, vi } from "vitest";
import StructuredList, { listColumns } from "../src/components/StructuredList.js";

const DATA = [
    { name: "Ann", role: "Admin", id: 7 },
    { name: "Bob", role: null, id: "b,1" }
];

const rows = container => [...container.querySelectorAll("cds-structured-list-body > cds-structured-list-row")];
const texts = container => rows(container).map(row => [...row.children].map(cell => cell.textContent));
const headings = container => [...container.querySelectorAll("cds-structured-list-header-cell")].map(cell => cell.textContent);

// Carbon isn't loaded: a row selects itself in its click listener, then the
// click reaches the list
const select = async (row, list) => {
    rows(list).forEach(other => {
        other.selected = other === row;
    });
    await act(async () => {
        row.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
        await Promise.resolve();
    });
};

describe("listColumns", () => {
    it("takes DataTable's columns, a dict of headings, or the data's keys", () => {
        expect(listColumns(DATA, [{ id: "role", name: "Role" }, { id: "name" }])).toEqual([
            ["role", "Role"],
            ["name", "name"]
        ]);
        expect(listColumns(DATA, { name: "Name" })).toEqual([
            ["name", "Name"],
            ["role", "role"],
            ["id", "id"]
        ]);
        expect(listColumns([{ a: 1 }, { b: 2 }])).toEqual([
            ["a", "a"],
            ["b", "b"]
        ]);
    });
});

describe("StructuredList", () => {
    it("renders headings and cells, empty for None, as a plain list by default", () => {
        const { container } = render(StructuredList, { id: "people", data: DATA, columns: { name: "Name" }, condensed: true, flush: true, setProps: vi.fn() });
        const el = container.querySelector("cds-structured-list#people");

        expect(headings(container)).toEqual(["Name", "role", "id"]);
        expect(texts(container)).toEqual([
            ["Ann", "Admin", "7"],
            ["Bob", "", "b,1"]
        ]);
        expect(el).toMatchObject({ condensed: true, flush: true });
        expect(el.hasAttribute("selection-name")).toBe(false);
        expect(rows(container)[0].hasAttribute("selection-value")).toBe(false);
    });

    it("renders components in cells, e.g. links", () => {
        // A component as Dash renders it: a DashWrapper element holding its JSON
        const DashWrapper = ({ _passedComponent: { props } }) => React.createElement("a", { href: props.href }, props.children);
        const link = React.createElement(DashWrapper, { _passedComponent: { type: "A", namespace: "dash_html_components", props: { href: "https://data.worldbank.org", children: "World Bank" } } });
        const { container } = render(StructuredList, { data: [{ indicator: "GDP", source: link }], setProps: vi.fn() });

        const anchor = rows(container)[0].querySelector("cds-structured-list-cell a");
        expect([anchor.textContent, anchor.getAttribute("href")]).toEqual(["World Bank", "https://data.worldbank.org"]);
    });

    it("with single selection, selects `selected` by row_key, and reports the user's choice", async () => {
        const setProps = vi.fn();
        const { container, rerender } = render(StructuredList, { id: "people", data: DATA, selection: "single", row_key: "id", selected: 7, setProps });
        const el = container.querySelector("cds-structured-list");
        const [ann, bob] = rows(container);

        expect([el.getAttribute("selection-name"), ann.getAttribute("selection-name"), ann.getAttribute("selection-value")]).toEqual(["people", "people", "0"]);
        expect([ann.selected, bob.selected]).toEqual([true, false]);
        // Flush can't go with selection (Carbon)
        expect(el.flush).toBe(false);

        await select(bob, container);
        expect(setProps).toHaveBeenCalledWith({ selected: "b,1" });

        // From a callback: not reported back
        setProps.mockClear();
        rerender({ id: "people", data: DATA, selection: "single", row_key: "id", selected: 7, setProps });
        expect([ann.selected, bob.selected]).toEqual([true, false]);
        rerender({ id: "people", data: DATA, selection: "single", row_key: "id", selected: null, setProps });
        expect([ann.selected, bob.selected]).toEqual([false, false]);
        expect(setProps).not.toHaveBeenCalled();
    });

    it("identifies rows by index without a row_key", async () => {
        const setProps = vi.fn();
        const { container } = render(StructuredList, { data: DATA, selection: "single", setProps });

        expect(container.querySelector("cds-structured-list").getAttribute("selection-name")).toMatch(/^list/);
        await select(rows(container)[1], container);
        expect(setProps).toHaveBeenCalledWith({ selected: 1 });
    });
});
