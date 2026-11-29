// The menu button and overflow menu, used as a user would, in each package's
// inputs app.
import { expect, test } from "./fixtures.mjs";
import { expectValues, open } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

const item = (page, id, label) => page.locator(`#${id} cds-menu-item[label="${label}"]`);

test("a menu button reports each choice, the same item again too", async ({ page }) => {
    await page.locator("#menu").click();
    await item(page, "menu", "Edit").click();
    await expectValues(page, { menu: "edit", menu_count: 1 });

    await page.locator("#menu").click();
    await item(page, "menu", "Edit").click();
    await expectValues(page, { menu: "edit", menu_count: 2 });
});

test("a menu button's submenu items can be chosen, but not disabled items", async ({ page }) => {
    await page.locator("#menu").click();
    await item(page, "menu", "Locked").click({ force: true });
    await item(page, "menu", "Export as").hover();
    await item(page, "menu", "CSV").click();
    await expectValues(page, { menu: "csv", menu_count: 1 });
});

test("an overflow menu reports its choices", async ({ page }) => {
    // Its icon is drawn in Carbon's icon colour, not the white it inherited
    // (invisible on a light page)
    expect(await page.locator("#overflow > svg").evaluate(svg => getComputedStyle(svg).fill)).not.toBe("rgb(255, 255, 255)");

    await page.locator("#overflow").click();
    await item(page, "overflow", "Delete").click();
    await expectValues(page, { overflow: "delete", overflow_count: 1 });
    await expect(item(page, "overflow", "Delete")).toBeHidden();
});
