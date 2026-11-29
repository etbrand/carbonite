// The data table, used as a user would, in each package's table app.
import { expect, test } from "./fixtures.mjs";
import { expectValues } from "./helpers.mjs";

test.beforeEach(async ({ page, tableURL }) => {
    test.skip(!tableURL, "no table app for this package yet");
    await page.goto(tableURL);
    await expect(page.locator("#values")).toContainText('"selected"');
});

// The rows the user sees (the current page, matching the search), by name
const shownRows = page => page.locator("cds-table-body > cds-table-row").filter({ visible: true });
const shownNames = page => shownRows(page).evaluateAll(rows => rows.map(row => row.querySelector("cds-table-cell").textContent.trim()));
const row = (page, name) => shownRows(page).filter({ has: page.locator("cds-table-cell", { hasText: new RegExp(`^${name}$`) }) });
const header = (page, label) => page.locator("cds-table-header-cell", { hasText: label }).filter({ visible: true });
const search = page => page.locator("cds-table-toolbar-search input").filter({ visible: true });

test("shows the first page of rows, in data order", async ({ page }) => {
    await expect.poll(() => shownNames(page)).toEqual(["Ann", "Bob", "Cy", "Dee", "Eve"]);
    await expectValues(page, { selected: [], page_size: 5 });
});

test("sorts numbers by value, both ways, and back to data order", async ({ page }) => {
    await header(page, "Age").click();
    await expect.poll(() => shownNames(page)).toEqual(["Bob", "Fay", "Hal", "Jon", "Dee"]);

    await header(page, "Age").click();
    await expect.poll(() => shownNames(page)).toEqual(["Cy", "Ivy", "Lou", "Gus", "Kim"]);

    await header(page, "Age").click();
    await expect.poll(() => shownNames(page)).toEqual(["Ann", "Bob", "Cy", "Dee", "Eve"]);
});

test("searches the rows and their details, from the first page", async ({ page }) => {
    await page.locator("cds-pagination .cds--pagination__button--forward").click();
    await expect.poll(() => shownNames(page)).toEqual(["Fay", "Gus", "Hal", "Ivy", "Jon"]);

    await search(page).fill("Red");
    await expect.poll(() => shownNames(page)).toEqual(["Ann", "Cy", "Gus", "Jon"]);

    // The details' text is searched too
    await search(page).fill("notes");
    await expect.poll(() => shownNames(page)).toEqual(["Ann", "Cy"]);

    await search(page).fill("");
    await expect.poll(() => shownNames(page)).toEqual(["Ann", "Bob", "Cy", "Dee", "Eve"]);
});

test("pages through the rows, and changes the page size", async ({ page }) => {
    const forward = page.locator("cds-pagination .cds--pagination__button--forward");
    await forward.click();
    await expect.poll(() => shownNames(page)).toEqual(["Fay", "Gus", "Hal", "Ivy", "Jon"]);
    await forward.click();
    await expect.poll(() => shownNames(page)).toEqual(["Kim", "Lou"]);

    await page.locator("cds-pagination select").first().selectOption("10");
    await expectValues(page, { page_size: 10 });
    await expect.poll(async () => (await shownNames(page)).length).toBe(10);
});

test("selects rows, keeps them across pages, and shows the batch actions", async ({ page }) => {
    await row(page, "Ann").locator("input[type=checkbox]").check({ force: true });
    await row(page, "Cy").locator("input[type=checkbox]").check({ force: true });
    await expectValues(page, { selected: ["Ann", "Cy"] });

    // On another page, the selection stays
    await page.locator("cds-pagination .cds--pagination__button--forward").click();
    await row(page, "Gus").locator("input[type=checkbox]").check({ force: true });
    await expectValues(page, { selected: ["Ann", "Cy", "Gus"] });

    // The batch actions replace the toolbar while rows are selected
    await page.locator("#delete").click();
    await expectValues(page, { deletes: 1, selected: ["Ann", "Cy", "Gus"] });
});

test("the header checkbox selects the rows on the current page", async ({ page }) => {
    await page.locator("cds-table-header-row input[type=checkbox]").filter({ visible: true }).check({ force: true });
    await expectValues(page, { selected: ["Ann", "Bob", "Cy", "Dee", "Eve"] });
});

test("the server can set the selection", async ({ page }) => {
    await page.locator("#select_two").click();
    await expectValues(page, { selected: ["Ann", "Cy"] });
    await expect(row(page, "Ann").locator("input[type=checkbox]")).toBeChecked();
    await expect(row(page, "Bob").locator("input[type=checkbox]")).not.toBeChecked();
});

test("expands rows with details, which only they can do", async ({ page }) => {
    const expander = name => row(page, name).locator(".cds--table-expand__button");
    // Carbon collapses the details row to a sliver rather than hiding it,
    // which Playwright counts as visible: go by its height
    const detailsHeight = () =>
        page.locator("cds-table-expanded-row", { hasText: "Ann's notes" }).filter({ visible: true }).evaluate(el => el.getBoundingClientRect().height);
    expect(await detailsHeight()).toBeLessThan(2);

    await expander("Ann").click();
    await expect.poll(detailsHeight).toBeGreaterThan(20);

    await expect(expander("Bob")).toBeHidden();
});

test("clicking a cell's button reports it, every time", async ({ page }) => {
    await row(page, "Bob").locator("button.carbonite-cell-action").click();
    await expectValues(page, { cell: { key: "Bob", column: "team" }, cell_count: 1 });

    await row(page, "Bob").locator("button.carbonite-cell-action").click();
    await expectValues(page, { cell_count: 2 });
});

test("the batch bar's Cancel clears the whole selection, from any page", async ({ page }) => {
    await row(page, "Ann").locator("input[type=checkbox]").check({ force: true });
    await expectValues(page, { selected: ["Ann"] });

    // On a page with none of the selected rows
    await page.locator("cds-pagination .cds--pagination__button--forward").click();
    await expect.poll(() => shownNames(page)).toEqual(["Fay", "Gus", "Hal", "Ivy", "Jon"]);
    await page.locator("cds-table-batch-actions").getByText("Cancel").click();
    await expectValues(page, { selected: [] });
    await expect(row(page, "Gus").locator("input[type=checkbox]")).not.toBeChecked();
});
