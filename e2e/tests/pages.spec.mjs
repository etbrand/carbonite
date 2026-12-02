// Pages and side navigation, used as a user would, in each package's pages
// app. The packages route differently (R between panels by the URL's #hash,
// Dash by its path, with Dash Pages), so the scenarios use each app's links
// (`routes`, from playwright.config.mjs) and check what the user sees.
import { expect, test } from "./fixtures.mjs";
import { currentNav, heading, navLink, navWidth, openPage } from "./nav-helpers.mjs";

test.describe("on a large screen", () => {
    test("starts on the first page, with the nav beside the content", async ({ page, pagesURL }) => {
        await openPage(page, pagesURL);

        await expect(heading(page)).toHaveText("Home");
        await expect.poll(() => currentNav(page)).toEqual(["Home"]);

        // The nav is always shown, 16rem wide, and the content starts after it;
        // no menu button
        expect(await navWidth(page)).toBe(256);
        expect((await heading(page).boundingBox()).x).toBeGreaterThanOrEqual(256);
        await expect(page.locator("cds-header-menu-button")).toBeHidden();
        // Every item has its icon
        await expect(page.locator("cds-side-nav-link svg")).toHaveCount(3);
    });

    test("nav links move between pages without reloading", async ({ page, pagesURL, routes }) => {
        await openPage(page, pagesURL);
        await page.evaluate(() => {
            window.notReloaded = true;
        });

        await navLink(page, "Reports").click();
        await expect(heading(page)).toHaveText("Reports");
        await expect.poll(() => currentNav(page)).toEqual(["Reports"]);
        expect(new URL(page.url()).href).toBe(new URL(routes.Reports, pagesURL).href);

        await navLink(page, "Settings").click();
        await expect(heading(page)).toHaveText("Settings");
        await expect.poll(() => currentNav(page)).toEqual(["Settings"]);

        expect(await page.evaluate(() => window.notReloaded)).toBe(true);
    });

    test("nav links keep the app's own address under a worker's <base>, as on Posit Connect", async ({ page, pagesURL, routes }) => {
        // Posit Connect and Shiny Server serve each session through a
        // worker, giving the page <base href="_w_<id>/">: a link written as
        // "#route" would resolve to the worker's URL, /_w_<id>/#route
        await openPage(page, pagesURL);
        await page.evaluate(() => {
            const base = document.createElement("base");
            base.href = "_w_0123abcd/";
            document.head.prepend(base);
        });
        expect(await page.evaluate(() => document.baseURI)).toContain("/_w_0123abcd/");
        const reports = new URL(routes.Reports, pagesURL).href;

        // Opened in a new tab or copied, a link is the app's page
        const href = await navLink(page, "Reports").evaluate(link => new URL(link.getAttribute("href"), document.baseURI).href);
        expect(href).toBe(reports);

        await navLink(page, "Reports").click();
        await expect(heading(page)).toHaveText("Reports");
        expect(page.url()).toBe(reports);
    });

    test("back and forward move between the pages visited", async ({ page, pagesURL }) => {
        await openPage(page, pagesURL);
        await navLink(page, "Reports").click();
        await expect(heading(page)).toHaveText("Reports");

        await page.goBack();
        await expect(heading(page)).toHaveText("Home");
        await expect.poll(() => currentNav(page)).toEqual(["Home"]);

        await page.goForward();
        await expect(heading(page)).toHaveText("Reports");
        await expect.poll(() => currentNav(page)).toEqual(["Reports"]);
    });

    test("a link to a page opens on that page", async ({ page, pagesURL, routes }) => {
        await openPage(page, pagesURL, routes.Settings);

        await expect(heading(page)).toHaveText("Settings");
        await expect.poll(() => currentNav(page)).toEqual(["Settings"]);
    });

    test("moving to another page starts at its top", async ({ page, pagesURL }) => {
        await openPage(page, pagesURL);
        await page.mouse.move(800, 500);
        await page.mouse.wheel(0, 1500);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

        await navLink(page, "Reports").click();
        await expect(heading(page)).toHaveText("Reports");
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("a modified click opens the page in a new tab, leaving this one", async ({ page, context, pagesURL }) => {
        await openPage(page, pagesURL);

        const [newTab] = await Promise.all([
            context.waitForEvent("page"),
            navLink(page, "Reports").click({ modifiers: ["Control"] })
        ]);

        await expect(heading(newTab)).toHaveText("Reports");
        await expect(heading(page)).toHaveText("Home");
        await expect.poll(() => currentNav(page)).toEqual(["Home"]);
        await newTab.close();
    });
});

test.describe("on a small screen", () => {
    test.use({ viewport: { width: 400, height: 800 } });

    test("the menu button opens the nav over the content, and choosing a page closes it", async ({ page, pagesURL }) => {
        await openPage(page, pagesURL);
        const expanded = () => page.locator("cds-side-nav").evaluate(nav => nav.expanded);

        // The nav is hidden, and the content uses the full width
        expect(await navWidth(page)).toBe(0);
        expect((await heading(page).boundingBox()).x).toBeLessThan(40);

        await page.locator("cds-header-menu-button").click();
        await expect.poll(expanded).toBe(true);
        await expect.poll(() => navWidth(page)).toBe(256);

        await navLink(page, "Settings").click();
        await expect(heading(page)).toHaveText("Settings");
        await expect.poll(expanded).toBe(false);
        await expect.poll(() => navWidth(page)).toBe(0);
        await expect.poll(() => currentNav(page)).toEqual(["Settings"]);
    });
});
