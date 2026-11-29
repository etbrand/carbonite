// Tabs, the interactive tags, an expandable tile and an accordion, used as a
// user would, in each package's inputs app.
import { expect, test } from "./fixtures.mjs";
import { expectValues, open } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

const panel = (page, name) => page.locator("p", { hasText: `${name} panel` });

test("tabs show the selected tab's panel, and report it", async ({ page }) => {
    await expectValues(page, { tabs: "overview" });
    await expect(panel(page, "Overview")).toBeVisible();
    await expect(panel(page, "Data")).toBeHidden();

    await page.locator("#tabs cds-tab", { hasText: "Data" }).click();
    await expectValues(page, { tabs: "data" });
    await expect(panel(page, "Data")).toBeVisible();
    await expect(panel(page, "Overview")).toBeHidden();

    // A disabled tab can't be selected
    await page.locator("#tabs cds-tab", { hasText: "Admin" }).click({ force: true });
    await expectValues(page, { tabs: "data" });
    await expect(panel(page, "Admin")).toBeHidden();
});

test("a selectable tag toggles", async ({ page }) => {
    await page.locator("#sel_tag").click();
    await expectValues(page, { sel_tag: true });
    expect(await page.locator("#sel_tag").evaluate(tag => tag.selected)).toBe(true);

    await page.locator("#sel_tag").click();
    await expectValues(page, { sel_tag: false });
});

test("a dismissible tag closes from its button, and reports it", async ({ page }) => {
    await expect(page.locator("#dis_tag")).toBeVisible();

    await page.locator("#dis_tag .cds--tag__close-icon").click();
    await expectValues(page, { dis_tag: true });
    await expect(page.locator("#dis_tag")).toBeHidden();
});

test("an operational tag counts clicks, without staying selected", async ({ page }) => {
    await page.locator("#op_tag").click();
    await expectValues(page, { op_tag: 1 });
    await page.locator("#op_tag").click();
    await expectValues(page, { op_tag: 2 });

    expect(await page.locator("#op_tag").evaluate(tag => Boolean(tag.selected))).toBe(false);
});

test("an expandable tile shows its details when expanded", async ({ page }) => {
    const tile = page.locator("#tile");
    const expanded = () => tile.evaluate(el => el.expanded);

    expect(await expanded()).toBe(false);
    await expect(page.getByText("Tile summary")).toBeVisible();

    await tile.click();
    await expect.poll(expanded).toBe(true);
    await expect(page.getByText("Tile details")).toBeVisible();
    await expectValues(page, { tile: true });

    await tile.click();
    await expect.poll(expanded).toBe(false);
    await expectValues(page, { tile: false });
});

test("an accordion item opens from its title", async ({ page }) => {
    const item = page.locator("#acc_item");
    const isOpen = () => item.evaluate(el => el.open);

    expect(await isOpen()).toBe(false);
    await expect(page.getByText("Accordion body")).toBeHidden();

    await page.locator("#acc_item .cds--accordion__heading").click();
    await expect.poll(isOpen).toBe(true);
    await expect(page.getByText("Accordion body")).toBeVisible();
    await expectValues(page, { acc_item: true });

    await page.locator("#acc_item .cds--accordion__heading").click();
    await expect.poll(isOpen).toBe(false);
    await expectValues(page, { acc_item: false });
});

test("a structured list selects a row by click or arrow key, and reports it", async ({ page }) => {
    const row = name => page.locator("#people cds-structured-list-row", { hasText: name });
    await expectValues(page, { people: null });

    await row("Bob").click();
    await expectValues(page, { people: "Bob" });
    expect(await row("Bob").evaluate(el => el.selected)).toBe(true);

    await page.keyboard.press("ArrowDown");
    await expectValues(page, { people: "Cy" });
    expect(await row("Bob").evaluate(el => el.selected)).toBe(false);
});
