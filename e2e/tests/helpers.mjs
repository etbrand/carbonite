// Helpers for the shared scenarios. Playwright's CSS locators reach into
// open shadow roots, so "#combo input" finds the <input> inside Carbon's
// combo box.
import { expect } from "@playwright/test";

// The app's input values: the JSON it shows in #values
export async function values(page) {
    const text = await page.locator("#values").textContent();
    return text ? JSON.parse(text) : {};
}

// Wait until the app reports these values (others may be anything)
export async function expectValues(page, expected) {
    await expect.poll(() => values(page), { message: `values ${JSON.stringify(expected)}` }).toMatchObject(expected);
}

// Open the app with its values shown
export async function open(page) {
    await page.goto("/");
    await expect(page.locator("#values")).toContainText('"clicks"');
}

// Open a Carbon list box (dropdown, combo box, multi-select) by its chevron,
// clear of a multi-select's count badge and a combo box's text
export async function openList(page, id) {
    await page.locator(`#${id} .cds--list-box__menu-icon`).click();
    await expect.poll(() => page.locator(`#${id}`).evaluate(el => el.open)).toBe(true);
}

// The text Carbon shows in a dropdown's button: the chosen item, or the
// placeholder
export function shownLabel(page, id) {
    return page.locator(`#${id} .cds--list-box__label`);
}
