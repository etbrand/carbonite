// The side nav as a rail (carbon_sidebar(rail = TRUE), SideNav(rail=True)),
// in each package's pages app run with CARBONITE_RAIL=1 (`railURL`). The
// packages lay a rail out by different means (R marks the page
// .carbonite-page--rail; Dash's Page can't see its sidebar's props, so the
// shared CSS matches it with :has), so the layout is checked here, in both.
import { expect, test } from "./fixtures.mjs";
import { currentNav, heading, navLink, navWidth, openPage } from "./nav-helpers.mjs";

// The content's left edge: just after the 3rem (48px) rail, plus the
// content's 1rem padding
const CONTENT_LEFT = 48 + 16;

const contentLeft = async page => Math.round((await heading(page).boundingBox()).x);

// Move the pointer away from the rail, over the content
const leaveRail = page => page.mouse.move(900, 600);

for (const [screen, viewport] of [
    ["a large screen", { width: 1280, height: 1000 }],
    ["a small screen", { width: 400, height: 800 }]
]) {
    test.describe(`on ${screen}`, () => {
        test.use({ viewport });

        test("is a strip of icons, with the content after it", async ({ page, railURL }) => {
            await openPage(page, railURL);
            await leaveRail(page);

            await expect.poll(() => navWidth(page)).toBe(48);
            expect(await contentLeft(page)).toBe(CONTENT_LEFT);

            // Each item's icon shows within the strip
            const icons = await page.locator("cds-side-nav-link svg").evaluateAll(svgs => svgs.map(svg => svg.getBoundingClientRect()));
            expect(icons).toHaveLength(3);
            for (const icon of icons) {
                expect(icon.width).toBe(16);
                expect(icon.right).toBeLessThanOrEqual(48);
            }
        });
    });
}

test.describe("on a large screen", () => {
    test("expands over the content on hover, and collapses after", async ({ page, railURL }) => {
        await openPage(page, railURL);
        await leaveRail(page);
        await expect.poll(() => navWidth(page)).toBe(48);

        await navLink(page, "Reports").hover();
        await expect.poll(() => navWidth(page)).toBe(256);
        // Over the content: it doesn't move
        expect(await contentLeft(page)).toBe(CONTENT_LEFT);

        await leaveRail(page);
        await expect.poll(() => navWidth(page)).toBe(48);
    });

    test("moves between pages from the expanded rail, marking the current one", async ({ page, railURL }) => {
        await openPage(page, railURL);
        await expect.poll(() => currentNav(page)).toEqual(["Home"]);

        await navLink(page, "Settings").hover();
        await navLink(page, "Settings").click();
        await expect(heading(page)).toHaveText("Settings");
        await expect.poll(() => currentNav(page)).toEqual(["Settings"]);

        // Collapsed again, the current page is still marked
        await leaveRail(page);
        await expect.poll(() => navWidth(page)).toBe(48);
        await expect.poll(() => currentNav(page)).toEqual(["Settings"]);
        expect(await contentLeft(page)).toBe(CONTENT_LEFT);
    });

    test("keyboard focus expands it too", async ({ page, railURL }) => {
        await openPage(page, railURL);
        await leaveRail(page);
        await expect.poll(() => navWidth(page)).toBe(48);

        await navLink(page, "Home").focus();
        await expect.poll(() => navWidth(page)).toBe(256);
    });
});
