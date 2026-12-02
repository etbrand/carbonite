// The inputs, used as a user would, in each package's app. Every test runs
// once per package (the projects in playwright.config.mjs).
import { expect, test } from "./fixtures.mjs";
import { expectValues, open, openList, shownLabel } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

test("starts with nothing chosen", async ({ page }) => {
    await expectValues(page, {
        text: "",
        number: null,
        toggle: false,
        select: null,
        dropdown: null,
        combo: null,
        multi: [],
        checks: [],
        radio: null,
        tabs: "overview",
        sel_tag: false,
        dis_tag: false,
        op_tag: 0,
        tile: false,
        acc_item: false,
        slider: 5,
        range: [20, 80],
        time: null,
        switcher: "chart",
        date: null,
        dates: [null, null],
        menu: null,
        menu_count: 0,
        overflow: null,
        overflow_count: 0,
        upload: null,
        upload_text: null,
        steps: 1,
        people: null,
        popover: false,
        modal_ok: 0,
        clicks: 0
    });
    await expect(shownLabel(page, "dropdown")).toHaveText("Choose");
});

test("text input reports each keystroke", async ({ page }) => {
    await page.locator("#text input").pressSequentially("Ada");
    await expectValues(page, { text: "Ada" });

    await page.locator("#text input").press("Backspace");
    await expectValues(page, { text: "Ad" });
});

test("number input: typing, deleting, and the step buttons", async ({ page }) => {
    const field = page.locator("#number input");

    await field.pressSequentially("4.5");
    await expectValues(page, { number: 4.5 });

    // Deleting one character at a time reaches empty (Carbon used to move the
    // caret to the start after "4.5" and a backspace: srcjs/number-input.js)
    for (let i = 0; i < 3; i++) {
        await field.press("Backspace");
    }
    await expect(field).toHaveValue("");
    await expectValues(page, { number: null });

    // Steps of 2, up to the max of 10
    await page.locator("#number .up-icon").click();
    await expectValues(page, { number: 2 });
    for (let i = 0; i < 6; i++) {
        await page.locator("#number .up-icon").click();
    }
    await expectValues(page, { number: 10 });
    await page.locator("#number .down-icon").click();
    await expectValues(page, { number: 8 });
});

test("toggle switches on and off", async ({ page }) => {
    await page.locator("#toggle .cds--toggle__switch").click();
    await expectValues(page, { toggle: true });

    await page.locator("#toggle .cds--toggle__switch").click();
    await expectValues(page, { toggle: false });
});

test("select reports the chosen value, commas included", async ({ page }) => {
    const select = page.locator("#select select");
    // While the placeholder shows, no hover text
    await expect(select).not.toHaveAttribute("title");

    await select.selectOption({ label: "Gamma, Delta" });
    await expectValues(page, { select: "c,d" });
    // Hovering shows the chosen label, not the item's index (Carbon's title)
    await expect(select).toHaveAttribute("title", "Gamma, Delta");

    await select.selectOption({ label: "Alpha" });
    await expectValues(page, { select: "a" });
    await expect(select).toHaveAttribute("title", "Alpha");
});

test("dropdown reports the chosen item and shows it", async ({ page }) => {
    await openList(page, "dropdown");
    await page.locator("#dropdown cds-dropdown-item", { hasText: "Gamma, Delta" }).click();

    await expectValues(page, { dropdown: "c,d" });
    await expect(shownLabel(page, "dropdown")).toHaveText("Gamma, Delta");
});

test("combo box filters as the user types, and clears", async ({ page }) => {
    const field = page.locator("#combo input");
    const shown = page.locator("#combo cds-combo-box-item:visible");

    // Typing filters the options; Enter chooses the first match
    await field.pressSequentially("ga");
    await expect(shown).toHaveText(["Gamma, Delta"]);
    await field.press("Enter");
    await expectValues(page, { combo: "c,d" });
    await expect(field).toHaveValue("Gamma, Delta");

    // The × button clears it
    await page.locator("#combo #selection-button").click();
    await expectValues(page, { combo: null });

    // So does deleting the text and leaving the field (Carbon clears the
    // value without its select event: srcjs/controllers/choices.js)
    await field.pressSequentially("Be");
    await field.press("Enter");
    await expectValues(page, { combo: "b" });
    await field.press("Control+a");
    await field.press("Backspace");
    await field.press("Tab");
    await expectValues(page, { combo: null });
});

test("multi-select reports a list in the options' order, commas included", async ({ page }) => {
    await openList(page, "multi");
    await page.locator("#multi cds-multi-select-item", { hasText: "Gamma, Delta" }).click();
    await page.locator("#multi cds-multi-select-item", { hasText: "Alpha" }).click();
    await page.keyboard.press("Escape");

    await expectValues(page, { multi: ["a", "c,d"] });
    await expect(page.locator("#multi .cds--tag")).toContainText("2");

    // The badge's × clears them all
    await page.locator("#multi #selection-button").click();
    await expectValues(page, { multi: [] });
});

test("checkbox group reports the checked values in order", async ({ page }) => {
    await page.locator("#checks cds-checkbox", { hasText: "Gamma, Delta" }).click();
    await page.locator("#checks cds-checkbox", { hasText: "Alpha" }).click();
    await expectValues(page, { checks: ["a", "c,d"] });

    await page.locator("#checks cds-checkbox", { hasText: "Alpha" }).click();
    await expectValues(page, { checks: ["c,d"] });
});

test("radio group reports the chosen value", async ({ page }) => {
    await page.locator("#radio cds-radio-button", { hasText: "Beta" }).click();
    await expectValues(page, { radio: "b" });

    await page.locator("#radio cds-radio-button", { hasText: "Gamma, Delta" }).click();
    await expectValues(page, { radio: "c,d" });
});

test("the server can set every input, and new choices", async ({ page }) => {
    await page.locator("#update").click();

    await expectValues(page, {
        text: "Set",
        number: 6,
        toggle: true,
        select: "c,d",
        dropdown: "b",
        combo: "b",
        multi: ["a", "c,d"],
        checks: ["b"],
        radio: "e",
        tabs: "data",
        sel_tag: true,
        tile: true,
        acc_item: true,
        slider: 8,
        range: [10, 30],
        time: "14:05",
        switcher: "table",
        steps: 3,
        people: "Cy",
        date: "2026-06-15",
        dates: ["2026-07-01", "2026-07-10"],
        clicks: 1
    });
    await expect(page.getByText("Tile details")).toBeVisible();
    await expect(page.getByText("Accordion body")).toBeVisible();
    await expect(page.locator("p", { hasText: "Data panel" })).toBeVisible();
    await expect(page.locator("p", { hasText: "Overview panel" })).toBeHidden();
    await expect(page.locator("p", { hasText: "Table panel" })).toBeVisible();
    await expect(page.locator("p", { hasText: "Chart panel" })).toBeHidden();

    // What the user sees follows
    await expect(page.locator("#text input")).toHaveValue("Set");
    await expect(page.locator("#number input")).toHaveValue("6");
    await expect(page.locator("#select select")).toHaveValue(/.+/);
    expect(await page.locator("#select select").evaluate(s => s.options[s.selectedIndex].text.trim())).toBe("Gamma, Delta");
    await expect(shownLabel(page, "dropdown")).toHaveText("Beta");
    await expect(page.locator("#combo input")).toHaveValue("Beta");
    await expect(page.locator("#multi .cds--tag")).toContainText("2");
    await expect(page.locator("#multi cds-multi-select-item")).toHaveCount(4);
    expect(await page.locator("#checks cds-checkbox").evaluateAll(boxes => boxes.map(b => b.checked))).toEqual([false, true, false]);
    await expect(page.locator("#radio cds-radio-button")).toHaveCount(4);
    expect(await page.locator("#radio cds-radio-button").evaluateAll(radios => radios.map(r => r.checked))).toEqual([
        false,
        false,
        false,
        true
    ]);

    await expect(page.locator("#slider cds-slider-input input")).toHaveValue("8");
    await expect(page.locator("#range cds-slider-input#upper input")).toHaveValue("30");
    await expect(page.locator("#time input")).toHaveValue("2:05");
    await expect(page.locator("#time cds-time-picker-select select")).toHaveValue("PM");
    await expect.poll(() => page.locator("#progress").evaluate(bar => bar.value)).toBe(80);
    await expect(page.locator("#date cds-date-picker-input input")).toHaveValue("06/15/2026");
    expect(await page.locator("#dates cds-date-picker-input input").evaluateAll(inputs => inputs.map(input => input.value))).toEqual(["07/01/2026", "07/10/2026"]);

    // The user can still change an input after the server has set it
    await page.locator("#radio cds-radio-button", { hasText: "Alpha" }).click();
    await expectValues(page, { radio: "a", clicks: 1 });
});

test("a hidden label still names its input, in Chrome's accessibility tree", async ({ page }) => {
    const region = page.locator("#region");
    // Not shown
    await expect(region.locator("label")).toHaveClass(/cds--visually-hidden/);

    // Chrome's own accessibility tree (where an aria-label on the element
    // left the select unnamed): the select inside the element is "Region"
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const comboboxes = nodes.filter(node => node.role?.value === "combobox").map(node => node.name?.value);
    expect(comboboxes).toContain("Region");
    await expect(region.locator("select")).toHaveAccessibleName("Region");
});
