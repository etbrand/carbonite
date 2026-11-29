// Sliders, the time picker and the content switcher, used as a user would,
// in each package's inputs app.
import { expect, test } from "./fixtures.mjs";
import { expectValues, open, values } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

test("a slider moves with the keyboard and its number box", async ({ page }) => {
    await expectValues(page, { slider: 5 });

    await page.locator("#slider #thumb").focus();
    await page.keyboard.press("ArrowRight");
    await expectValues(page, { slider: 6 });

    const box = page.locator("#slider cds-slider-input input");
    await box.fill("3");
    await box.press("Tab");
    await expectValues(page, { slider: 3 });
});

test("a slider follows a drag, reporting where it's let go", async ({ page }) => {
    // The mouse works in the viewport
    await page.locator("#slider").scrollIntoViewIfNeeded();
    const thumb = await page.locator("#slider #thumb").boundingBox();
    const track = await page.locator("#slider #track").boundingBox();
    const y = track.y + track.height / 2;

    await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
    await page.mouse.down();
    await page.mouse.move(track.x + track.width * 0.7, y, { steps: 5 });
    await page.mouse.move(track.x + track.width + 20, y, { steps: 5 });
    // Carbon throttles pointer moves: rest at the end before letting go, as
    // a user would, so the last move isn't dropped
    await page.waitForTimeout(100);
    await page.mouse.move(track.x + track.width + 25, y);
    await page.mouse.up();

    await expectValues(page, { slider: 10 });
    await expect(page.locator("#slider cds-slider-input input")).toHaveValue("10");
});

test("a range slider reports both ends", async ({ page }) => {
    await expectValues(page, { range: [20, 80] });

    await page.locator("#range #thumb-upper").focus();
    await page.keyboard.press("ArrowLeft");
    await expectValues(page, { range: [20, 79] });

    await page.locator("#range #thumb").focus();
    await page.keyboard.press("ArrowRight");
    await expectValues(page, { range: [21, 79] });
});

test("a time picker reports 24-hour times, and flags text that isn't one", async ({ page }) => {
    await expectValues(page, { time: null });
    const box = page.locator("#time input");

    await box.pressSequentially("2:30");
    await expectValues(page, { time: "02:30" });

    await page.locator("#time cds-time-picker-select select").selectOption("PM");
    await expectValues(page, { time: "14:30" });

    await box.fill("25:00");
    await expectValues(page, { time: null });
    await box.press("Tab");
    await expect.poll(() => page.locator("#time").evaluate(el => el.invalid)).toBe(true);

    await box.fill("9:05");
    await expectValues(page, { time: "21:05" });
    await expect.poll(() => page.locator("#time").evaluate(el => el.invalid)).toBe(false);
});

test("a content switcher shows the selected option's panel, and reports it", async ({ page }) => {
    const panel = name => page.locator("p", { hasText: `${name} panel` });
    await expectValues(page, { switcher: "chart" });
    await expect(panel("Chart")).toBeVisible();
    await expect(panel("Table")).toBeHidden();

    await page.locator("#switcher cds-content-switcher-item", { hasText: "Table" }).click();
    await expectValues(page, { switcher: "table" });
    await expect(panel("Table")).toBeVisible();
    await expect(panel("Chart")).toBeHidden();

    // A disabled option can't be selected
    await page.locator("#switcher cds-content-switcher-item", { hasText: "Map" }).click({ force: true });
    await expectValues(page, { switcher: "table" });
    await expect(panel("Map")).toBeHidden();
});

// A day of the month the calendar shows (not the neighbouring months' days)
const day = (page, id, n) =>
    page.locator(`#${id} .flatpickr-day:not(.prevMonthDay):not(.nextMonthDay)`).getByText(String(n), { exact: true });

test("a date picker reports a picked day, and a typed date", async ({ page }) => {
    await expectValues(page, { date: null });
    const box = page.locator("#date cds-date-picker-input input");

    // The calendar opens at the current month
    await box.scrollIntoViewIfNeeded();
    await box.click();
    await day(page, "date", 15).click();
    await expect.poll(async () => (await values(page)).date?.slice(8)).toBe("15");

    await box.fill("03/04/2026");
    await box.press("Enter");
    await expectValues(page, { date: "2026-03-04" });
});

test("a date range picker reports both ends, once the second is picked", async ({ page }) => {
    await expectValues(page, { dates: [null, null] });

    await page.locator("#dates cds-date-picker-input[kind='from'] input").scrollIntoViewIfNeeded();
    await page.locator("#dates cds-date-picker-input[kind='from'] input").click();
    await day(page, "dates", 10).click();
    // Just the start: not a range yet
    await expect(page.locator("#dates cds-date-picker-input[kind='from'] input")).not.toHaveValue("");
    await expectValues(page, { dates: [null, null] });

    await day(page, "dates", 20).click();
    await expect.poll(async () => {
        const { dates } = await values(page);
        return dates.map(date => date?.slice(8));
    }).toEqual(["10", "20"]);
});
