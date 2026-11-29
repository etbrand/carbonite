// The modal, toast, progress indicator and popover, used as a user would, in
// each package's inputs app.
import { expect, test } from "./fixtures.mjs";
import { expectValues, open } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

const modal = page => page.locator("cds-modal", { hasText: "Modal body" });

test("a modal opens from a button, and closes from Cancel or the app's answer to OK", async ({ page }) => {
    await expect(modal(page)).toBeHidden();

    await page.locator("#open_modal").click();
    await expect(page.getByText("Modal body")).toBeVisible();
    await modal(page).locator("cds-button", { hasText: "Cancel" }).click();
    await expect(page.getByText("Modal body")).toBeHidden();

    await page.locator("#open_modal").click();
    await expect(page.getByText("Modal body")).toBeVisible();
    await page.locator("#modal_ok").click();
    await expectValues(page, { modal_ok: 1 });
    await expect(page.getByText("Modal body")).toBeHidden();

    // It opens again
    await page.locator("#open_modal").click();
    await expect(page.getByText("Modal body")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("Modal body")).toBeHidden();
});

test("a toast appears in the corner, and goes when closed", async ({ page }) => {
    await page.locator("#notify").click();
    const toast = page.locator(".carbonite-toast-stack cds-toast-notification", { hasText: "Saved" });
    await expect(toast).toBeVisible();
    await expect(toast).toContainText("Toast body");

    // Fixed at the top right of the window
    const box = await toast.boundingBox();
    const width = page.viewportSize().width;
    expect(box.x + box.width).toBeGreaterThan(width - 100);
    expect(box.y).toBeLessThan(150);

    await toast.locator(".cds--toast-notification__close-button").click();
    await expect(toast).toHaveCount(0);
});

test("a clickable progress indicator moves to the clicked step", async ({ page }) => {
    await expectValues(page, { steps: 1 });
    await page.locator("#steps cds-progress-step[label='Review']").click();
    await expectValues(page, { steps: 3 });
    await page.locator("#steps cds-progress-step[label='Details']").click();
    await expectValues(page, { steps: 2 });
});

test("a popover opens from its trigger, and closes on Escape", async ({ page }) => {
    // Carbon shows the popover with this class; its content keeps a layout
    // box while hidden, so Playwright's visibility check can't tell
    const container = page.locator("#popover .cds--popover-container");
    await expect(container).not.toHaveClass(/cds--popover--open/);

    await page.locator("#help").click();
    await expect(container).toHaveClass(/cds--popover--open/);
    await expectValues(page, { popover: true });

    await page.keyboard.press("Escape");
    await expect(container).not.toHaveClass(/cds--popover--open/);
    await expectValues(page, { popover: false });
});
