# CLAUDE.md

## Project Overview
Shiny input, output, and layout bindings for IBM's Carbon Design System (`@carbon/web-components` and `@carbon/styles`). A monorepo: the R package is in `r-shiny/`, the Dash package in `py-dash/`, the Shiny for Python package (all of the R package's components) in `py-shiny/`, the shared JavaScript and Sass in `srcjs/`.
- **R Stack:** R, `shiny`, `htmltools`, `roxygen2`, `devtools`, `testthat`, `cli`
- **Python Stack (Dash):** Python, `dash` 4, `uv`, hatchling, `pytest` with Dash's `dash_duo` browser fixture; React wrappers built with Vite
- **Python Stack (Shiny for Python):** Python, `shiny`, `htmltools`, `uv`, hatchling, `pytest`
- **Frontend Stack:** Node.js, `@carbon/web-components`, `@carbon/styles`, Sass, custom `Shiny.InputBinding` / `Shiny.OutputBinding` JavaScript

## Common Commands
### Frontend (Node)
All npm commands run from `srcjs/` (that's where `package.json` lives), e.g. `cd srcjs && npm run build`.
- **Install JS dependencies:** `npm install`
- **Build JS/CSS bundle:** `npm run build` (outputs to `r-shiny/inst/www/carbon/`, and copies it, with `r-shiny/inst/www/carbon-page.css`, into `py-shiny/shiny_carbonite/www/` (the `copyToPyShiny()` plugin); then writes the icon data `py-shiny/shiny_carbonite/icons.json.gz` with `scripts/icons.mjs`)
- **Watch mode for development:** `npm run watch`
- **Run JS tests:** `npm test` (Vitest + happy-dom; `npm run test:watch` to re-run on change)
- **Run single JS test file:** `npm test -- test/utils.test.js`

`npm test` goes through `srcjs/scripts/vitest.mjs` rather than calling `vitest` directly: on Windows a lower-case drive letter in the working directory (`c:\...`) makes Vitest fail with "Vitest failed to find the runner". Keep the wrapper.

### R Package
Run all R commands from `r-shiny/` (the package root; its `.Rprofile` activates renv), e.g. `cd r-shiny && Rscript -e "devtools::test()"`. The R source is in `r-shiny/R/`.
- **Update documentation & NAMESPACE:** `Rscript -e "devtools::document()"`
- **Run all tests:** `Rscript -e "devtools::test()"`
- **Run single test file:** `Rscript -e "testthat::test_file('tests/testthat/test-filename.R')"`
- **Run R CMD check:** `Rscript -e "devtools::check()"`
- **Install package locally:** `Rscript -e "devtools::install()"`

### Dash Package
Run from `py-dash/`. It has its own `package.json` (React wrappers, Vite, Vitest, `react-docgen`) and uses `uv` for Python; `srcjs/` must have its `npm install` done too, since `srcjs/core.js` resolves Carbon from `srcjs/node_modules`.
- **Install:** `npm install` and `uv sync`
- **Build:** `npm run build` (Vite bundle into `dash_carbonite/dist/`, the icon data `dash_carbonite/icons.json.gz` from `srcjs/node_modules/@carbon/icons` via the shared `../srcjs/scripts/icons.mjs`, then `dash-generate-components` writes the Python classes from `src/components/`)
- **JS tests:** `npm test` (uses `srcjs/scripts/vitest.mjs`)
- **Python and browser tests:** `uv run pytest` (after a build; headless Chrome for the browser tests)
- **Package:** `uv build`. The sdist is an explicit `include` list in `pyproject.toml`; check its contents after adding top-level files.
- **Example app:** `uv run python usage.py`

### Shiny for Python Package
Run from `py-shiny/`, after `npm run build` in `srcjs/` (which puts the shared bundle and icon data in the package).
- **Install:** `uv sync`
- **Tests:** `uv run pytest`: parity with the R package (`tests/test_parity.py`: each case in `tests/golden/cases.json` renders R's markup, or for an update function sends R's messages, compared with the golden `.html`/`.json` files), and what parity can't cover (`tests/test_components.py`: modules, argument checks, `show_*`/`remove_*` through `insert_ui()`)
- **Golden files:** after changing R's markup or update messages for a ported function, or adding a case to `tests/golden/cases.json`, run `Rscript ../py-shiny/tests/golden/make.R` from `r-shiny/` and commit the golden files. `make.R` documents the stand-ins cases use for R values (named vectors, data frames, tags, calls; `"..."` for positional arguments)
- **Package:** `uv build` (the sdist is an explicit `include` list)
- **Example app:** `uv run shiny run app.py`

### Releasing the Python Packages
- **Version:** `py-dash/package.json` (dash-carbonite; also the npm package's) or `py-shiny/shiny_carbonite/_version.py` (shiny-carbonite); add the release to the package's `CHANGELOG.md`.
- **Rehearse:** run `release-python.yaml` by hand from GitHub's Actions tab, choosing the package: it builds from a clean checkout and publishes to TestPyPI only.
- **Release:** push a tag `dash-carbonite-v<version>` or `shiny-carbonite-v<version>`: the workflow checks the tag matches the package's version, runs `twine check --strict`, checks the wheel imports, and publishes to TestPyPI, then PyPI (Trusted Publishing, through the `testpypi` and `pypi` environments).
- **Development builds:** `.github/workflows/dev-wheels.yaml` attaches both wheels, built from each push to `main`, to the `dev` pre-release on GitHub; until a package is on PyPI its README (and `pages/index.html`) tells people to `pip install` that wheel's URL. A wheel's file name has its version, so when a version changes, update those URLs. (`pip install git+...` can't work: the wheels bundle the JavaScript build's output, which isn't in git; `shiny_carbonite` raises an ImportError saying so when its built files are missing.)
- **Minimum versions:** each package's CI has an `oldest` job testing the built wheel on Python 3.10 with the minimum dependencies, pinned in the workflow: change those pins with `requires-python` or `dependencies` in `pyproject.toml`.

### Documentation Site
https://etbrand.github.io/carbonite/, built and published by `.github/workflows/docs.yaml` on each push to `main` (Settings > Pages > Source: GitHub Actions): the landing page `pages/index.html`, and under it each package's site.
- **R (`/r/`):** pkgdown, configured in `r-shiny/_pkgdown.yml` (every exported function must be in a `reference` section). Build from `r-shiny/` with `Rscript -e "pkgdown::build_site()"` into `docs/`; it needs Pandoc (locally, `RSTUDIO_PANDOC` can point at Quarto's, in its `bin/tools`).
- **Shiny for Python (`/py-shiny/`) and Dash (`/dash/`):** Quarto with quartodoc, configured in `py-shiny/docs/_quarto.yml` and `py-dash/docs/_quarto.yml` (their reference sections list every function or component); the home pages include the READMEs and changelogs. Build from the `docs/` folder with `uv run --group docs quartodoc build`, then (Dash) `uv run --group docs python tidy_reference.py`, then `uv run --group docs quarto render`, into `_site/`. The `docs` dependency groups pin `griffe<2` (quartodoc 0.11 passes an option griffe 2 dropped). Dash's components are listed as `Button.Button` (each class is in a module of its own name, which `dash_carbonite.Button` would also name); `tidy_reference.py` shows them as `Button` and replaces dash-generate-components' "A Button component." summaries with each docstring's first sentence.
- **Links:** READMEs appear on the docs site and PyPI, so link to files in the repository with full GitHub URLs, not relative paths.

### Shared Browser Tests
Run from `e2e/` (Playwright, with the installed Chrome): `npm install`, then `npm test` (every package), `npm run test:r`, `npm run test:dash` or `npm run test:py-shiny`. Playwright starts the apps itself (R from `r-shiny/`, Dash from `py-dash/`, Shiny for Python from `py-shiny/`, which must be built), and reuses one already running on its port, so stop stale ones after changing a package.

## Architecture & Directory Structure
- `py-shiny/` — the Shiny for Python package, `shiny_carbonite`. Shiny for Python runs the same browser-side Shiny as R, so it uses the R package's bundle and bindings unchanged: the package is Python functions with R's names (`carbon_text_input(id, ...)`, `update_carbon_text_input(id, ...)`) that render R's markup (checked by `tests/test_parity.py`) and send R's update messages. Ids go through `shiny.module.resolve_id()`; updates through `require_active_session(session).send_input_message()`. Python takes `choices` in Shiny for Python's form (a list, or `{value: label}`; nested dicts are select groups) and `data` as a pandas or polars data frame, records or a dict of columns; otherwise arguments are R's (`inputId` is `id`; where R's `...` takes attributes, `**kwargs` as in Shiny's own functions (`TagAttrValue`; `Any` in the `update_carbon_*()` functions, which set properties)), and numbering is R's (progress steps and unkeyed rows from 1). The table: a `formatter` takes a value (R's, the column); `row_details` functions get the row as a dict; `carbon_table(id = )` is `resolve_id()`d. `render_carbon_table` subclasses `render.ui`: its `transform()` registers the lazy-details effect on the root session, reading `input[ResolvedId("<full id>_details_request")]` (a module's full id contains `-`, which the root session would otherwise reject), and renders details with `session._process_ui()`. `update_carbon_progress_bar()` sends with `session._send_message_sync()`, as Shiny's own sync senders do (`send_custom_message()` is async). `www/` and `icons.json.gz` are build output, copied in by the `srcjs/` build; the rest is hand-written. Don't send Shiny inputs before the session's `init` (e.g. on `shiny:connected`): Python's server ends the session; report them on `shiny:sessioninitialized`.
- `r-shiny/` — the R package:
  - `r-shiny/R/` — R wrapper functions for Carbon components, `htmltools::htmlDependency()` definitions, and `update*()` server functions
  - `r-shiny/inst/www/` — Compiled JavaScript bundles, Carbon CSS, and custom Shiny input/output bindings (generated by Node build; do not edit compiled files manually)
  - `r-shiny/man/` — Auto-generated `.Rd` documentation files (generated via `devtools::document()`)
  - `r-shiny/tests/testthat/` — Unit tests for R tag generation, attribute mapping, dependency attachment, and the messages sent by `update_carbon_*()` (`helper-inputs.R` provides a `fake_session()` that records them)
  - `r-shiny/data-raw/` — Demo Shiny apps showcasing Carbon components and bindings, and `icons.R`, which builds `R/sysdata.rda` (excluded from the package build)
- `py-dash/` — the Dash package:
  - `py-dash/src/components/` — one React wrapper per Carbon component (`React.createElement`, no JSX). Their `propTypes` and doc comments become the generated Python classes. Files starting with `_` are skipped by the generator; shared helpers go in `src/` (`src/element.js` has the `useProperties`/`useEvent` hooks; `src/listbox.js` has `useListBox()`, shared by `Dropdown`, `ComboBox` and `MultiSelect`: items are valued by their index in `options`, mapped back when reporting, so values of any type, commas included, survive Carbon's string and comma-joined values; `src/navigation.js` does `dcc.Link`-style navigation: `history.pushState` then a `_dashprivate_pushstate` event, which `dcc.Location` and Dash Pages listen for). The page layout CSS is shared with R, in `srcjs/carbonite.scss`.
  - `py-dash/src/index.js` — the bundle entry: imports `srcjs/core.js` and exports the components on the `dash_carbonite` global.
  - `py-dash/dash_carbonite/` — the Python package. Only the hand-written modules (`__init__.py`; `_pages.py` with `page_nav_items()`; `_icons.py` with `icon()` and `icon_names()`; `_toasts.py` with `toast()` and `remove_toast()`, the dicts a `Notifications` area takes) are in git; `dist/`, `icons.json.gz`, the component `.py` files, `_imports_.py` and the JSON metadata are build output. A new hand-written module needs a `!dash_carbonite/<name>.py` line in `py-dash/.gitignore`.
  - Icons: Python resolves them (`dc.icon("home")` returns `{view_box, svg, size}`), so the JS bundle carries no icon data; a component's `icon` prop takes that shape (declared inline in its `propTypes`) and renders it with `renderIcon()` from `src/icon.js`. The data is the same as the R package's `R/sysdata.rda`.
  - `py-dash/LICENSE`, `NOTICE` and `LICENSES/` — the wheel's license notices. `LICENSES/` copies `r-shiny/inst/licenses/` (hatchling can only ship files inside `py-dash/`); `tests/test_licenses.py` checks they match. When the bundled third-party code changes, update both `NOTICE` and `r-shiny/inst/COPYRIGHTS`.
  - `py-dash/test/` — Vitest tests for the wrappers (Carbon not loaded); `py-dash/tests/` — pytest tests (`test_components.py` in the browser; `test_icons.py`, `test_licenses.py` without).
- `srcjs/` — Source JavaScript and Sass. `srcjs/core.js` is the framework-neutral part (Carbon components, `carbonite.scss`, and the Carbon fixes `date-picker.js` (min/max dates, calendar placement), `file-uploader-accept.js`, `popover.js` (opens a popover from its trigger, closes it on Escape), `table-expand.js` (no expand button on table rows without details), `slider.js`, `number-input.js`, `accordion-disabled.js` and `expandable-tile.js`, which patch Carbon's element classes) shared by every package; `srcjs/carbonite.js` is the Shiny entry point, adding the input bindings in `srcjs/bindings/` and the modules that talk to Shiny or rely on R's markup.
- `srcjs/controllers/nav.js` — the side nav's behaviour around each package's routing (R: panels by `#hash` in `srcjs/carbon-page.js`; Dash: paths, in `NavItem`): which clicks to leave to the browser (`isBrowserClick`), marking the current link (`markCurrent`), and after an in-app move scrolling to the top and closing the nav on small screens (`afterNavigate`). The page layout (`.carbonite-page`, `--sidebar`, `--rail`, `__main`) is shared CSS in `srcjs/carbonite.scss`, which both packages' pages render; `r-shiny/inst/www/carbon-page.css` keeps only R's panels and reveal.
- `srcjs/controllers/` — one framework-neutral controller per input (`simple.js`: text, toggle, number, button, menu; `choices.js`: select, dropdown, combo box, multi-select, checkbox and radio groups, structured list; `files.js`: the file uploader's chosen files; `display.js`: expandable tile, accordion item, tabs, content switcher, and the selectable, dismissible and operational tags; `pickers.js`: slider, time picker, date picker; `feedback.js`: modal, notifications, popover, progress indicator, and `setProgress()` for the progress bar; `table.js`: the data table's pure logic, `sortRows()`, `rowMatches()` (Carbon's search) and `pageWindow()`, plus `syncCarbonSelection()`, used by R's `table-sort.js`, `table-pagination.js` and selection binding, and by the Dash table), shared by the Shiny bindings (used by both Shiny packages) and the Dash wrappers. Each has `read(el)`, `write(el, value)` (no change events) and `subscribe(el, onChange)` (returns an unsubscribe function, and handles Carbon's quirks: the combo box's silent clear, the number input's event order). A controller calls `onChange(true)` for changes that come in bursts (a slider drag, typing in the time picker): `registerControllerBinding()`'s `ratePolicy` debounces those for Shiny; choice inputs add `refresh(el)` (after items change) and `render(el, options)` (rebuild items, for Shiny updates). `options.js` holds `normalizeOptions()` (the `dcc.Dropdown` formats) and the value encoding: choice items are valued by their 0-based index, and the element keeps the choices' values in a `data-values` JSON attribute (R markup) or the `_carboniteValues` property (Dash, `render()`), so values can be any type and contain commas. `srcjs/vite-plugins.js` holds the font-copying plugin both builds use. Keep this directory's name: the published R package's `inst/COPYRIGHTS` links to it on GitHub.
- `e2e/` — browser tests shared by the packages: the same scenarios (`e2e/tests/`) against each package's inputs app, pages app and table app (`e2e/apps/`), which follow the contracts in `e2e/README.md` (pages routed per package: `routes` in `playwright.config.mjs`). They use the inputs as a user would and check the values the app reports (`#values`) and what Carbon shows.
- `srcjs/test/` — Vitest unit tests for the bindings. `test/setup.js` stubs the global `Shiny` object (use `getBinding("carbon.xxx")` to fetch a registered binding) and provides real jQuery. Carbon components are not loaded, so `cds-*` elements are plain elements whose properties tests set directly.

## Code Style & Conventions
### R Conventions
- Prefix internal helper functions with a dot (e.g., `.build_carbon_tag()`).
- Use `cli::cli_abort()` for user-facing input validation and error messages.
- Document all exported functions with `roxygen2` tags (`@param`, `@return`, `@export`, `@examples`) and run `devtools::document()` after modifying signatures.
- Return `htmltools::tagList` or `htmltools::tags` objects with attached `htmlDependency()`. Every exported component attaches `carbon_dependency()` itself (via `.build_carbon_tag()` or `.with_carbon_dependency()`) so it works outside `carbon_page()`; htmltools de-duplicates it.
- Always namespace calls (`htmltools::tags$div`, not `tags$div`): the package must not rely on the user having attached `shiny`. Add any newly used package to `Imports` in `DESCRIPTION`.

### Carbon & Shiny Binding Conventions
- **Web Component Events:** Carbon Web Components emit custom events (e.g., `cds-number-input`, `cds-select-selected`, `cds-checkbox-changed`). Always listen to Carbon's custom events rather than standard native DOM `change` events. Exception: `cds-text-input` emits no custom input event, so its binding listens to the native `input` event (composed, bubbles out of the shadow root). Check the component source in `srcjs/node_modules/@carbon/web-components/es/components/` before assuming an event name.
- **Controllers first:** an input's element handling (events, quirks, reading and writing its value) goes in its controller in `srcjs/controllers/`, not in the Shiny binding or the Dash wrapper, so every package gets it. The Shiny binding is then `registerControllerBinding(name, selector, controller, { emptyValue, valueKey })` from `bindings/controller-binding.js`, and the Dash wrapper calls `useController()`.
- **Choice values:** R markup values choice items by index (`.choice_items()` in `r-shiny/R/utils.R`) and puts the choices' values, as strings, in `data-values` (`.values_json()`); a value attribute on the element itself (a combo box's, a multi-select's) is the chosen indices. `update_carbon_*()` sends `choices` as an ordered list of `{label, value}` (a select's groups as `{label, options}`; `.choices_message()`) and `value` as the values themselves.
- **Selected Values:** Shiny serialises length-1 R vectors as scalars, so a message's `value` may be `"a"` or `["a", "b"]`. Normalise with `toArray()` from `controllers/options.js` (or `toValueArray()` from `bindings/utils.js` in the non-controller bindings) and compare exact values, never `string.includes()`.
- **Shadow DOM Values:** Read component state from the host element's properties (e.g., `el.value`, `el.checked`, `el.selected`) rather than querying inside `#shadow-root` unless required.
- **Reactivity Propagation:** Ensure `subscribe(el, callback)` invokes `callback()` on the exact Carbon custom event so downstream Shiny `reactive()` expressions invalidate properly (not just `observeEvent()`).
- **Update Messages:** Handle `receiveMessage(el, data)` in custom input bindings to support R `update*()` functions, updating element properties/attributes cleanly without triggering infinite event loops.

### Dash Wrapper Conventions
- **React 18 and custom elements:** Dash serves React 18 by default, which passes props to custom elements as string attributes and can't listen to their events. Set Carbon properties with `useProperties(ref, {...})` and listen with `useEvent(ref, type, handler)` from `src/element.js`; pass `class: className`, not `className`, to the `cds-*` element.
- **Inputs use their controller:** `useController(ref, controller, { value, setProps, values, empty })` from `src/element.js` writes `value` (on mount, then whenever the element shows something else), reports the user's changes with `setProps` (only real changes), and for choice inputs puts the options' values on the element. Render choice items with `value: String(index)`.
- **Prop names:** follow Dash conventions (`n_clicks`, `value`, `className`, `style`) and use the R argument names, in snake_case, for the rest (`helper_text`, `invalid_text`); map them to Carbon's property names (`helperText`) in `useProperties`.
- **Defaults:** give defaults in the destructured props (react-docgen reads them), not `defaultProps`. Dash doesn't send React defaults to callbacks: an unset prop arrives as `None`.
- **Shared code:** anything framework-neutral (a Carbon fix, a style) goes in `srcjs/core.js` or what it imports, so both packages get it.

## Workflow & Verification Rules
1. Whenever modifying files in `srcjs/`, run `npm test`, then `npm run build` so `r-shiny/inst/www/` reflects the latest bundle before running R tests.
2. Whenever adding or modifying exported R functions or parameters, run `devtools::document()`.
3. Never manually edit files inside `r-shiny/man/` or `r-shiny/NAMESPACE`.
4. Add `testthat` tests for every new component wrapper, verifying rendered HTML attributes, CSS classes, and dependency attachment.
5. Add Vitest tests in `srcjs/test/` for every new or changed controller (`controllers.test.js`: read, write, subscribe with the exact event, render) and input binding, covering `find`, `getValue`, `subscribe`/`unsubscribe`, and `receiveMessage`.
6. Keep the R `update_carbon_*()` message keys and the JS `receiveMessage()` in sync: test the keys on the R side (`test-update-inputs.R`) and their handling on the JS side.
7. Changes to `srcjs/core.js` or anything it imports affect every package: rebuild and test them all (`srcjs/`, `py-dash/`, `py-shiny/`). Changes to the Shiny bundle (`srcjs/carbonite.js` and what it imports) reach `py-shiny/` too.
8. For every new or changed Dash component, add Vitest tests in `py-dash/test/` (properties set, events reported through `setProps`, values from callbacks not reported back) and a `dash_duo` test in `py-dash/tests/`, then run `npm run build` so the generated Python classes are current.
9. For an input in several packages, add it to each package's app in `e2e/apps/` (and the contract in `e2e/README.md`) and a scenario in `e2e/tests/`; run `npm test` in `e2e/` after changing shared code (`srcjs/`) or an adapter.
10. For a function ported to `py-shiny/`, add a case to `py-shiny/tests/golden/cases.json` and regenerate the golden files, test its update messages in `py-shiny/tests/test_components.py`, and once the e2e app that covers it exists for `py-shiny`, add it there.
