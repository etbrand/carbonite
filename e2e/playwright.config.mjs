// Browser tests shared by the packages: every scenario in tests/ runs against
// each package's app (apps/), which follow the same contract (README.md).
import { defineConfig } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Each package has an inputs app (apps/*/app.*), a pages app
// (apps/*/pages.*), which also runs with its side nav as a rail, and a table
// app (apps/*/table.*)
const PORTS = { r: 8901, dash: 8902, rPages: 8903, dashPages: 8904, rRail: 8905, dashRail: 8906, rTable: 8907, dashTable: 8908, pyPages: 8909, pyRail: 8910, py: 8911, pyTable: 8912 };

// Rscript: $RSCRIPT, else on Windows the newest R under Program Files (R
// doesn't put itself on the PATH there), else the PATH's
function rscript() {
    if (process.env.RSCRIPT) {
        return process.env.RSCRIPT;
    }
    const programFiles = "C:/Program Files/R";
    if (process.platform === "win32" && existsSync(programFiles)) {
        const newest = readdirSync(programFiles)
            .filter(dir => /^R-\d/.test(dir))
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .pop();
        if (newest) {
            return join(programFiles, newest, "bin", "Rscript.exe");
        }
    }
    return "Rscript";
}

// An R app in apps/r/, run from r-shiny/ so its renv library is used
// (`env`: extra environment variables, e.g. the pages apps' CARBONITE_RAIL)
function rApp(file, port, env = {}) {
    return {
        env: { ...process.env, ...env },
        command: `"${rscript()}" -e "shiny::runApp('../e2e/apps/r/${file}', port = ${port}, launch.browser = FALSE)"`,
        cwd: "../r-shiny",
        url: `http://127.0.0.1:${port}`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000
    };
}

// A Dash app in apps/dash/, run from py-dash/ so its environment (and built
// package) is used
function dashApp(file, port, env = {}) {
    return {
        env: { ...process.env, ...env },
        command: `uv run python ../e2e/apps/dash/${file} ${port}`,
        cwd: "../py-dash",
        url: `http://127.0.0.1:${port}`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000
    };
}

// A Shiny for Python app in apps/py-shiny/, run from py-shiny/ so its
// environment (and built package) is used
function pyShinyApp(file, port, env = {}) {
    return {
        env: { ...process.env, ...env },
        command: `uv run shiny run ../e2e/apps/py-shiny/${file} --port ${port}`,
        cwd: "../py-shiny",
        url: `http://127.0.0.1:${port}`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000
    };
}

export default defineConfig({
    testDir: "tests",
    // The apps keep state across a test's steps, so run each test's steps in
    // order, one test at a time per app
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? "github" : "list",
    timeout: 30_000,
    expect: { timeout: 6_000 },

    use: {
        // The installed Chrome, rather than a downloaded browser
        channel: "chrome",
        headless: true,
        viewport: { width: 1280, height: 1000 },
        colorScheme: "light",
        trace: "retain-on-failure"
    },

    // The same scenarios for each package. `pagesURL` and `routes` are the
    // options in tests/fixtures.mjs.
    projects: [
        {
            name: "r-shiny",
            use: {
                baseURL: `http://127.0.0.1:${PORTS.r}`,
                pagesURL: `http://127.0.0.1:${PORTS.rPages}`,
                railURL: `http://127.0.0.1:${PORTS.rRail}`,
                tableURL: `http://127.0.0.1:${PORTS.rTable}`,
                // carbon_page() routes between panels by the URL's #hash
                routes: { Home: "/#home", Reports: "/#reports", Settings: "/#settings" }
            }
        },
        {
            name: "py-dash",
            use: {
                baseURL: `http://127.0.0.1:${PORTS.dash}`,
                pagesURL: `http://127.0.0.1:${PORTS.dashPages}`,
                railURL: `http://127.0.0.1:${PORTS.dashRail}`,
                tableURL: `http://127.0.0.1:${PORTS.dashTable}`,
                // Dash Pages routes by the URL's path
                routes: { Home: "/", Reports: "/reports", Settings: "/settings" }
            }
        },
        {
            name: "py-shiny",
            use: {
                baseURL: `http://127.0.0.1:${PORTS.py}`,
                pagesURL: `http://127.0.0.1:${PORTS.pyPages}`,
                tableURL: `http://127.0.0.1:${PORTS.pyTable}`,
                railURL: `http://127.0.0.1:${PORTS.pyRail}`,
                // carbon_page() routes between panels by the URL's #hash, as in R
                routes: { Home: "/#home", Reports: "/#reports", Settings: "/#settings" }
            }
        }
    ],

    webServer: [
        rApp("app.R", PORTS.r),
        rApp("pages.R", PORTS.rPages),
        dashApp("app.py", PORTS.dash),
        dashApp("pages.py", PORTS.dashPages),
        rApp("pages.R", PORTS.rRail, { CARBONITE_RAIL: "1" }),
        rApp("table.R", PORTS.rTable),
        dashApp("table.py", PORTS.dashTable),
        pyShinyApp("app.py", PORTS.py),
        pyShinyApp("table.py", PORTS.pyTable),
        pyShinyApp("pages.py", PORTS.pyPages),
        pyShinyApp("pages.py", PORTS.pyRail, { CARBONITE_RAIL: "1" }),
        dashApp("pages.py", PORTS.dashRail, { CARBONITE_RAIL: "1" })
    ]
});
