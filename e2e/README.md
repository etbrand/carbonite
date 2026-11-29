# Shared browser tests

The same scenarios, run in Chrome against each package's apps: an inputs app
(`apps/r/app.R`, `apps/dash/app.py`) and a pages app with side navigation
(`apps/r/pages.R`, `apps/dash/pages.py`), run twice: with a full side nav
and with a rail. Each scenario
uses an input as a user would (clicks, typing, real keys) and checks the
value the app reports and what Carbon shows. A bug in shared code
(`srcjs/`), or in one package's adapter, shows up as that package's run
failing.

```sh
cd e2e
npm install
npm test             # both apps (Playwright starts them)
npm run test:r       # just the R app
npm run test:dash    # just the Dash app
```

Playwright uses the installed Chrome. It starts each app itself, so first:

- R: the `r-shiny/` package's dependencies (its renv library locally) and
  `pkgload`. `Rscript` comes from `$RSCRIPT`, else on Windows the newest R
  under `C:\Program Files\R`, else the PATH.
- Dash: `cd ../py-dash && npm install && uv sync && npm run build`, and
  `cd ../srcjs && npm install`.

An app that's already running on its port is reused (except in CI), so
stop old ones after changing a package.

## The inputs apps' contract

Both inputs apps have the same inputs, ids and behaviour, which the scenarios
(`tests/`) rely on. A Shiny for Python app would follow it too.

- Inputs (Carbon elements, with these ids): `text`, `number` (min 0, max 10,
  step 2), `toggle`, `select`, `dropdown`, `combo`, `multi`, `checks`,
  `radio`, and a button `update`. Also tabs `tabs` (Overview `"overview"`,
  Data `"data"`, and Admin `"admin"`, disabled; each panel a `<p>` reading
  "<Name> panel"), tags `sel_tag` (selectable, "Pinned"), `dis_tag`
  (dismissible, "Filter") and `op_tag` (operational, "Open"), an expandable
  tile `tile` ("Tile summary", expanding to "Tile details"), and an accordion
  item `acc_item` ("Details", opening to "Accordion body"). Then sliders
  `slider` ("Slider", 0 to 10, starting at 5) and `range` ("Range", a range
  slider from 0 to 100, starting at 20 to 80), a 12-hour time picker `time`
  ("Time", empty), and a content switcher `switcher` (Chart `"chart"`,
  Table `"table"`, and Map `"map"`, disabled; each panel a `<p>` reading
  "<Name> panel"), a date picker `date` ("Date") and a date range picker
  `dates` (both empty). The select, dropdown, combo box and multi-select
  have the placeholder "Choose".
- Choices, for every choice input: Alpha (`"a"`), Beta (`"b"`) and
  "Gamma, Delta" (`"c,d"`: a comma in both label and value).
- `#values` shows the inputs' values as JSON, with "nothing chosen" written
  the same way in both: `null` for one value, `[]` for several, `""` for
  text. (Each package's own tests check its exact values, e.g. R's `""` for
  an empty select.) `tabs` is the selected tab's value; `sel_tag` and
  `dis_tag` are booleans (selected; dismissed); `op_tag` and `clicks` are
  the operational tag's and update button's click counts; `tile` and
  `acc_item` are booleans (expanded; open); `slider` is a number and
  `range` `[start, end]`; `time` is a 24-hour `"HH:MM"` string or `null`;
  `switcher` is the selected option's value; `date` is a `"YYYY-MM-DD"` or
  `null`, and `dates` `[start, end]`, each a `"YYYY-MM-DD"` or `null`.
- Clicking `update` sets: text "Set", number 6, toggle on, select `"c,d"`,
  dropdown `"b"`, combo `"b"`, multi `["a", "c,d"]` with a fourth choice,
  Epsilon (`"e"`), checks `["b"]`, radio `"e"` with Epsilon added, tabs
  `"data"`, `sel_tag` selected, the tile expanded, the accordion item
  open, slider 8, range `[10, 30]`, time `"14:05"`, switcher `"table"`, date `"2026-06-15"` and dates
  `["2026-07-01", "2026-07-10"]`.

## The pages apps' contract

`apps/r/pages.R` and `apps/dash/pages.py` (for `tests/pages.spec.mjs`) are
pages with a side nav: Home, Reports and Settings, each nav item with an
icon. Each page shows its name in an `h1.page-heading`, then enough content
to scroll. The packages route differently, so each project in
`playwright.config.mjs` gives its pages app's address (`pagesURL`) and each
page's link (`routes`): R routes between `carbon_panel()`s by the URL's
`#hash`, Dash between Dash Pages by its path. The scenarios use these
options (`tests/fixtures.mjs`) and check what the user sees: the page shown,
the nav item marked current, the URL, back and forward, links to a page,
scrolling, new tabs, and the small-screen menu.

The pages apps also run with `CARBONITE_RAIL=1`, their side nav as a rail
(`railURL`), for `tests/rail.spec.mjs`: a 48px strip of icons at every
screen size, with the content after it, expanding over the content on hover
or keyboard focus. The packages mark a rail differently (R with a class,
Dash matched by `:has()`), so both are checked.

## Writing scenarios

- Playwright's CSS locators reach into open shadow roots: `#combo input` is
  the `<input>` inside Carbon's combo box.
- Use real interactions (`click`, `pressSequentially`, `press`), not
  property changes, so Carbon's own event handling is tested.
- Check the reported values with `expectValues()` and what Carbon shows with
  locators (`helpers.mjs`).
- A new input in both packages: add it to both apps (and the contract above),
  then a scenario.
