// Helpers for the pages and rail scenarios
import { expect } from "./fixtures.mjs";

// The heading of the page being shown
export const heading = page => page.locator("h1.page-heading:visible");

// The labels of the nav links Carbon shows as the current page
export function currentNav(page) {
    return page
        .locator("cds-side-nav-link")
        .evaluateAll(links =>
            links
                .filter(link => link.shadowRoot?.querySelector("a")?.classList.contains("cds--side-nav__link--current"))
                .map(link => link.textContent.trim())
        );
}

export const navLink = (page, label) => page.locator("cds-side-nav-link", { hasText: label });

// The width Carbon's side nav takes on screen (inside its shadow root)
export const navWidth = page =>
    page
        .locator("cds-side-nav")
        .evaluate(nav => Math.round(nav.shadowRoot.querySelector(".cds--side-nav").getBoundingClientRect().width));

// Open a page of an app (at `base`), and wait for its heading
export async function openPage(page, base, route = "") {
    await page.goto(new URL(route, base).href);
    await expect(heading(page)).toHaveCount(1);
}
