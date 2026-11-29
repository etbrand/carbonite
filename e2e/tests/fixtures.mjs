// Per-app options for the scenarios, set for each project (each package) in
// playwright.config.mjs:
//
// - pagesURL: the pages app's address (the inputs app is `baseURL`)
// - railURL: the pages app's address with its side nav as a rail
// - tableURL: the table app's address
// - routes: each page's link, {Home, Reports, Settings}: the packages route
//   differently (R by the URL's #hash, Dash by its path), so the scenarios
//   look links up here rather than writing them
import { test as base } from "@playwright/test";

export const test = base.extend({
    pagesURL: [null, { option: true }],
    railURL: [null, { option: true }],
    tableURL: [null, { option: true }],
    routes: [null, { option: true }]
});

export { expect } from "@playwright/test";
