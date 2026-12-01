# Shared browser tests

The same scenarios, run in Chrome against each package's apps (R Shiny in
`apps/r/`, Dash in `apps/dash/`, Shiny for Python in `apps/py-shiny/`): an
inputs app (`app.*`), a table app (`table.*`) and a pages app with side navigation
(`pages.*`), run twice: with a full side nav and with a rail. Each scenario
uses an input as a user would (clicks, typing, real keys) and checks the
value the app reports and what Carbon shows. A bug in shared code
(`srcjs/`), or in one package's adapter, shows up as that package's run
failing.

```sh
cd e2e
npm install
npm test               # every package's apps (Playwright starts them)
npm run test:r         # just the R apps
npm run test:dash      # just the Dash apps
npm run test:py-shiny  # just the Shiny for Python apps
```

Playwright uses the installed Chrome. It starts each app itself, so first:

- R: the `r-shiny/` package's dependencies (its renv library locally) and
  `pkgload`. `Rscript` comes from `$RSCRIPT`, else on Windows the newest R
  under `C:\Program Files\R`, else the PATH.
- Dash: `cd ../py-dash && npm install && uv sync && npm run build`, and
  `cd ../srcjs && npm install`.
- Shiny for Python: `cd ../srcjs && npm install && npm run build` (which puts
  the bundle in the package), then `cd ../py-shiny && uv sync`.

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
  `dates` (both empty), a menu button `menu` ("Actions": Edit `"edit"`,
  Locked `"locked"`, disabled, and a submenu "Export as" with CSV `"csv"`) and
  an overflow menu `overflow` (Rename `"rename"`, Delete `"delete"`), and a
  file uploader `upload` ("Upload", one file, accepting `.csv`). Then a
  progress bar `progress` ("Progress", at 30 of 100), a clickable progress
  indicator `steps` (Account, Details, Review), a popover `popover` whose
  trigger is a button "Help" and whose content is "Popover body", and
  buttons `open_modal` and `notify`. `open_modal` opens a modal "Confirm"
  ("Modal body", with buttons Cancel, which closes it, and OK, `modal_ok`,
  which the app answers by closing it); `notify` shows a success toast
  "Saved" ("Toast body") that stays until closed. Last, a structured list
  `people` with single selection (rows Ann, Bob and Cy, keyed by name,
  none selected). The select, dropdown, combo box and multi-select
  have the placeholder "Choose". After the multi-select, a select `region`
  labelled "Region" with its label hidden (`hide_label`), not in `#values`.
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
  `null`, and `dates` `[start, end]`, each a `"YYYY-MM-DD"` or `null`; `menu`
  and `overflow` are the item chosen last (`null` before any), and
  `menu_count` and `overflow_count` the number of choices; `upload` is the
  uploaded file's name and `upload_text` its text, without a final newline
  (both `null` before an upload); `steps` is the current step's number,
  from 1 (Dash counts from 0, so its app adds 1); `popover` is whether the
  popover is open; `modal_ok` counts clicks on the modal's OK; `people` is
  the selected row's name, or `null`.
- Clicking `update` sets: text "Set", number 6, toggle on, select `"c,d"`,
  dropdown `"b"`, combo `"b"`, multi `["a", "c,d"]` with a fourth choice,
  Epsilon (`"e"`), checks `["b"]`, radio `"e"` with Epsilon added, tabs
  `"data"`, `sel_tag` selected, the tile expanded, the accordion item
  open, the progress bar at 80, the progress indicator at step 3, `people` `"Cy"`, slider 8,
  range `[10, 30]`, time `"14:05"`, switcher `"table"`, date `"2026-06-15"` and dates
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

## The table apps' contract

One table (`tests/table.spec.mjs`):

- Rows: twelve people, `name` (the row key: Ann, Bob, Cy, Dee, Eve, Fay, Gus,
  Hal, Ivy, Jon, Kim, Lou), `age` (numbers: 34, 9, 110, 27, 45, 10, 62, 19,
  88, 23, 51, 70, so sorting them as text would be visibly wrong) and
  `team` (Red, Blue, Red, Green, Blue, Green, Red, Blue, Green, Red, Blue,
  Green). Headings Name, Age and Team; every column sortable.
- Details: Ann's ("Ann's notes") and Cy's ("Cy's notes") rows expand to
  show them; the others have none, and no expand button.
- Team is a clickable column: each cell is a button
  (`button.carbonite-cell-action`).
- Multiple selection by row key, a toolbar with a search box, and a batch
  action button `delete` ("Delete").
- Five rows a page, with page sizes 5 and 10.
- A button `select_two` that makes the server select Ann and Cy.
- `#values` shows: `selected` (the selected rows' names, `[]` for none),
  `page_size`, `cell` (`{key, column}` of the cell clicked last, or
  `null`), `cell_count` (cell clicks) and `deletes` (clicks on Delete).

## Writing scenarios

- Playwright's CSS locators reach into open shadow roots: `#combo input` is
  the `<input>` inside Carbon's combo box.
- Use real interactions (`click`, `pressSequentially`, `press`), not
  property changes, so Carbon's own event handling is tested.
- Check the reported values with `expectValues()` and what Carbon shows with
  locators (`helpers.mjs`).
- A new input in several packages: add it to each package's app (and the contract above),
  then a scenario.
