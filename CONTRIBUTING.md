# Contributing to carbonite

Thanks for helping! Bug reports, fixes, new components and documentation
improvements are all welcome. For anything bigger than a small fix, please
open an issue first so we can agree on the approach.

## How the repository fits together

carbonite is three packages sharing one browser side:

| Directory | What it is |
|---|---|
| `r-shiny/` | The R package, `carbonite` |
| `py-shiny/` | The Shiny for Python package, `shiny-carbonite`: the R package's functions, with the same names and markup |
| `py-dash/` | The Dash package, `dash-carbonite`: React wrappers around the same Carbon components |
| `srcjs/` | The JavaScript and Sass every package uses: Carbon's web components, fixes for Carbon issues, and the code that reads and writes each input |
| `e2e/` | Browser tests that run the same scenarios against an app in each package |

A few things follow from that:

- **A fix to how an input behaves usually belongs in `srcjs/`**, so all three
  packages get it. Each input has a *controller* in `srcjs/controllers/`
  that handles its Carbon element: reading and writing its value, its
  events, and Carbon's quirks. The Shiny bindings and the Dash wrappers are
  thin layers over those.
- **Shiny for Python renders exactly R's markup.** Its tests compare its
  output with golden files that the R package generates (see below).
- **The R package's built JavaScript is committed** (in
  `r-shiny/inst/www/carbon/`), so it installs from GitHub. The Python
  packages build theirs when their wheels are built.

## Setting up

You'll need [Node.js](https://nodejs.org/) (for `srcjs/` and `py-dash/`),
[R](https://www.r-project.org/) with devtools (for `r-shiny/`), and
[uv](https://docs.astral.sh/uv/) (for the Python packages). You only need the
tools for the parts you're working on, except that every package uses the
`srcjs/` build.

```sh
# The shared JavaScript: builds the bundle into r-shiny/inst/www/carbon/,
# and copies it into the Shiny for Python package
cd srcjs
npm install
npm run build

# Dash: its own bundle and the generated Python components
cd ../py-dash
npm install
uv sync
npm run build

# Shiny for Python
cd ../py-shiny
uv sync
```

For R, open `r-shiny/` (its `.Rprofile` activates renv) and run
`renv::restore()` if prompted.

## Running the tests

| Where | Command | What it checks |
|---|---|---|
| `srcjs/` | `npm test` | The controllers, the Shiny bindings and the Carbon fixes (Vitest) |
| `r-shiny/` | `Rscript -e "devtools::test()"` | R's logic, argument checks, update messages, and that R still renders the golden files |
| `py-shiny/` | `uv run pytest` | Parity with R's markup and messages, and what's particular to Python |
| `py-dash/` | `npm test`, then `uv run pytest` | The React wrappers (Vitest), then Dash-specific behaviour in a browser |
| `e2e/` | `npm install`, then `npm test` | The same user scenarios in each package's app (Playwright, with your installed Chrome) |

After changing `srcjs/`, rebuild (`npm run build` there, and in `py-dash/`
for Dash) before running the other packages' tests, and run the e2e tests:
a change there reaches every package.

The e2e tests start the apps themselves, and reuse one that's already running
on its port; stop any you started yourself after changing a package.

On Windows, run `npm test` rather than calling `vitest` directly: it goes
through a small wrapper that works around a Vitest problem with lower-case
drive letters.

## Golden files

`py-shiny/tests/golden/` holds what the R package renders for each case in
`cases.json`: markup as `.html`, and the messages update functions send as
`.json`. Shiny for Python's tests check it produces the same, and R's tests
check it still renders them.

If you change R's markup or messages on purpose, or add a case, regenerate
them from `r-shiny/` and commit the changes:

```sh
Rscript ../py-shiny/tests/golden/make.R
```

The diff of the golden files is then the change to the markup, which makes
it easy to review.

## Adding a component

1. **The controller** in `srcjs/controllers/` (for an input), with tests in
   `srcjs/test/controllers.test.js`. Listen to Carbon's own events (check the
   component's source in `srcjs/node_modules/@carbon/web-components/`).
2. **R:** the function in `r-shiny/R/`, documented with roxygen2 (then
   `devtools::document()`), its `update_carbon_*()` function, and tests of
   its logic and argument checks. Its Shiny binding is usually one line, with
   `registerControllerBinding()`, plus a row in the bindings table in
   `srcjs/test/controller-binding.test.js`.
3. **Golden cases** for its markup and update messages in
   `py-shiny/tests/golden/cases.json`, regenerated with `make.R`.
4. **Shiny for Python:** the same function in `py-shiny/shiny_carbonite/`.
5. **Dash:** a wrapper in `py-dash/src/components/`, using the controller
   through `useController()`, with Vitest tests of its props and values.
6. **e2e:** add it to each package's app in `e2e/apps/` (and the contract in
   `e2e/README.md`), with a scenario in `e2e/tests/`.
7. **Docs:** the reference sections in `r-shiny/_pkgdown.yml`,
   `py-shiny/docs/_quarto.yml` and `py-dash/docs/_quarto.yml`, and an entry in
   `r-shiny/NEWS.md` and the Python packages' `CHANGELOG.md`.

You don't have to do all of this for a first pull request: a component in one
package is a fine start, and we can add the others together.

## Pull requests

- Keep each pull request to one change, with tests for it.
- Make sure the tests above pass for the packages you touched.
- Add a line to `r-shiny/NEWS.md` or the Python packages' `CHANGELOG.md` for
  anything users will notice.
- Don't edit generated files by hand: `r-shiny/man/`, `r-shiny/NAMESPACE`,
  the R package's built bundle, or Dash's generated components.

## IBM and Carbon

carbonite is an independent project, not affiliated with or endorsed by IBM.
Please keep it that way in code and docs: say "for IBM's Carbon Design
System", and don't add IBM or Carbon logos.

## License

By contributing, you agree that your contributions are licensed under the
project's MIT license.
