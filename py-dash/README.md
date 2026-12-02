# dash-carbonite

<a href="https://github.com/etbrand/carbonite/actions/workflows/py-dash.yaml"><img src="https://github.com/etbrand/carbonite/actions/workflows/py-dash.yaml/badge.svg" alt="Tests"></a>
<a href="https://pypi.org/project/dash-carbonite/"><img src="https://img.shields.io/pypi/v/dash-carbonite" alt="PyPI version"></a>
<a href="https://pypi.org/project/dash-carbonite/"><img src="https://img.shields.io/pypi/pyversions/dash-carbonite" alt="Python versions"></a>

IBM's [Carbon Design System](https://carbondesignsystem.com/) for
[Dash](https://dash.plotly.com/). dash-carbonite wraps Carbon's official web
components (`@carbon/web-components`) as Dash components.

It has the same components as the R Shiny package
[carbonite](https://github.com/etbrand/carbonite), with Dash's conventions:
see [Components](#components).

Install it from PyPI (with pip, or `uv add` in a uv project):

```sh
pip install dash-carbonite
```

For the latest changes on `main`, not yet released, install the
development build from GitHub instead:

```sh
pip install https://github.com/etbrand/carbonite/releases/download/dev/dash_carbonite-0.1.1.dev0-py3-none-any.whl
```

(`pip install git+https://...` doesn't work: the package bundles the
output of the repository's JavaScript build, which isn't in git.)

```python
from dash import Dash, Input, Output, callback, html
import dash_carbonite as dc

app = Dash(__name__, title="Greeter")
app.layout = dc.Page(
    [
        dc.TextInput(id="name", label="Name"),
        dc.Select(
            id="greeting", label="Greeting", options=["Hello", "Welcome"], value="Hello"
        ),
        dc.Button("Greet", id="greet"),
        html.P(id="message"),
    ],
    title="Greeter",
    theme="g10",
)


@callback(
    Output("message", "children"),
    Input("greet", "n_clicks"),
    Input("name", "value"),
    Input("greeting", "value"),
)
def greet(n_clicks, name, greeting):
    return f"{greeting}, {name}!" if n_clicks else ""
```

## Demo app

[World Data Dashboard](https://evan-brand-world-data-py-dash.share.connect.posit.cloud/) is a larger dash-carbonite app: country profiles,
charts of social and economic indicators, and comparisons, using data from
the World Bank and Wikidata (source code at
[etbrand/world-data](https://github.com/etbrand/world-data/tree/main/py-dash)). It uses Carbon's light
theme, and switches to the dark theme in a browser set to dark mode. The same
app is also built with [R Shiny](https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/) and
[Shiny for Python](https://evan-brand-world-data-py-shiny.share.connect.posit.cloud/).

<a href="https://evan-brand-world-data-py-dash.share.connect.posit.cloud/"><img src="https://raw.githubusercontent.com/etbrand/carbonite/main/py-dash/docs/figures/demo-compare.webp" alt="The World Data Dashboard's comparisons page in Carbon's dark theme: two indicator dropdowns and a bubble chart of countries" width="100%"></a>

## Components

| Component | Updates | Like |
|---|---|---|
| `Page` | — | `carbon_page()` in R |
| `SideNav`, `NavItem` | the URL | `carbon_sidebar()`, `carbon_nav_item()` in R; `dcc.Link` |
| `Button` | `n_clicks` | `html.Button` |
| `TextInput` | `value`, as the user types | `dcc.Input` |
| `Select` | `value` | `dcc.Dropdown`, as a native drop-down |
| `Dropdown` | `value` | `dcc.Dropdown` |
| `ComboBox` | `value` | `dcc.Dropdown(searchable=True)`: typing filters the options |
| `MultiSelect` | `value`, a list | `dcc.Dropdown(multi=True)` |
| `CheckboxGroup` | `value`, a list | `dcc.Checklist` |
| `RadioGroup` | `value` | `dcc.RadioItems` |
| `Toggle` | `value`, True or False | a switch |
| `NumberInput` | `value`, a number, as the user types or steps | `dcc.Input(type="number")` |
| `TextArea` | `value`, as the user types | `dcc.Textarea` |
| `PasswordInput` | `value`, as the user types | `dcc.Input(type="password")` |
| `Tabs` | `value`, the selected tab | `dcc.Tabs` |
| `ContentSwitcher` | `value`, the selected option | `dcc.RadioItems`, as buttons |
| `Slider` | `value`, a number or `[start, end]`, when a drag ends | `dcc.Slider`, `dcc.RangeSlider` |
| `TimePicker` | `value`, a 24-hour `"HH:MM"` or `None` | |
| `DatePicker` | `date`, a `"YYYY-MM-DD"` or `None` | `dcc.DatePickerSingle` |
| `DateRangePicker` | `start_date`, `end_date` | `dcc.DatePickerRange` |
| `AccordionItem` (in an `Accordion`) | `open` | |
| `ExpandableTile` | `expanded` | |
| `SelectableTag` | `selected` | |
| `DismissibleTag` | `dismissed` | |
| `OperationalTag` | `n_clicks` | `html.Button` |
| `FileUploader` | `contents`, `filename`, `last_modified` | `dcc.Upload` |
| `MenuButton`, `OverflowMenu` | `value` (the item chosen last) and `n_clicks` | |
| `Modal` | `open` | `dbc.Modal` |
| `Popover` | `open` | `dbc.Popover` |
| `InlineNotification` | `open` | `dbc.Alert` |
| `Notifications` (with `dc.toast()`) | — | toasts |
| `ProgressIndicator` | `current`, the step index from 0 | |
| `ProgressBar` | — | `dbc.Progress` |
| `DataTable` | `selected`, `sort_by`, `page_current`, `page_size`, `expanded_rows`, `cell_clicked` / `n_cell_clicks`, `derived_*` | `dash_table.DataTable` |
| `StructuredList` | `selected`, with `selection="single"` | a light `dash_table.DataTable` |
| `Tile`, `Tag`, `Icon`, `Grid`, `Column` | — | display only |

Like `html.Button` and `dcc.Input`, a prop that isn't set in the layout
reaches callbacks as `None` until the user changes it (`n_clicks` is `None`
before the first click, and a `Select` without a `value` shows its
placeholder).

`Select`, `Dropdown`, `ComboBox`, `MultiSelect`, `CheckboxGroup` and `RadioGroup` take `options` the way
`dcc.Dropdown` does: a list of strings or numbers, a `{value: label}` dict, or
dicts with `label`, `value` and `disabled`. Values can be strings or numbers
(numbers come back as numbers), commas included. In a `Select`, a dict with
`label` and `options` is a group under a heading; the others have no headings
and list a group's options in its place.

`value` is `None` while nothing is chosen (the input shows its `placeholder`),
or for `MultiSelect` and `CheckboxGroup`, an empty list. A value from a callback that isn't one of
the options shows as nothing chosen.

`Page(theme=)` sets Carbon's theme: `"white"` (the default) or `"g10"`
(light), or `"g90"` or `"g100"` (dark). Viewers whose system is set to dark
mode get `"g100"`. Without a `Page`, pages use the white theme, or g100 in
dark mode.

`Tabs(tabs=[{"label", "value", "disabled"}, ...], children=[...])` shows the
child at each tab's position as its panel; without children it's just the
row of tabs. With no `value`, the first enabled tab is selected (and Dash is
told so). `Tile(href=)` makes the whole tile a link; a link within the app
moves without reloading, like `dcc.Link`. `Icon(icon=dc.icon("home"))` is a
standalone icon, decorative unless it has a `title`; `Button(icon=)` adds an
icon after a button's label.

`ContentSwitcher(options=[{"label", "value", "disabled", "icon"}, ...],
children=[...])` works like `Tabs`: each child is the panel of the option at
its position, and the first enabled option is selected without a `value`.
Give every option an `icon` for an icon-only switcher.

`Slider(value=[start, end])` is a range slider with two handles (set by the
first `value`). Like `dcc.Slider`, it reports a drag when the handle is let
go; `updatemode="drag"` reports every step. `TimePicker` reports a 24-hour
`"HH:MM"` on either `clock` (`"12"`, with AM/PM, or `"24"`), and `None`
while the text isn't a time, which is marked when the user leaves the box.

`DatePicker` and `DateRangePicker` use `dcc.DatePickerSingle`'s and
`dcc.DatePickerRange`'s prop names: `date`, `start_date`, `end_date`,
`min_date_allowed` and `max_date_allowed`, as `"YYYY-MM-DD"` strings (a
datetime's ISO string is cut to its date). A range is reported once both
ends are picked, or it's cleared. `date_format` is how the boxes show
dates, in Flatpickr's format (`"m/d/Y"`, the default; `"d/m/Y"`;
`"Y-m-d"`).

`MenuButton` and `OverflowMenu` take `items`: strings, dicts with `label`,
`value` (any type), and optionally `icon`, `shortcut`, `disabled` and
`danger`; `{"divider": True}`; or dicts with `label` and `items`, a
submenu. Choosing an item sets `value` and adds one to `n_clicks`: use
`Input(id, "n_clicks")` with `State(id, "value")` so choosing the same item
twice runs the callback twice.

`FileUploader` works like `dcc.Upload`: the browser reads the chosen files
and reports `contents` as base64 data URLs, with `filename` and
`last_modified` (lists with `multiple`). Decode them in a callback:

```python
content_type, data = contents.split(",", 1)
df = pd.read_csv(io.BytesIO(base64.b64decode(data)))
```

The whole file passes through the callback, so it suits files up to a few
tens of MB. `max_size` (bytes) lists bigger files with an error instead of
reporting them, and setting `contents` to `None` from a callback clears the
list.

`Modal`, `Popover` and `InlineNotification` have an `open` prop: set it
from a callback to show or hide them, and it becomes `False` when the user
closes them. A `Modal`'s `footer` holds its `Button`s; `Button(close_modal=True)`
closes the modal without a callback (e.g. "Cancel").

Toasts go to a `Notifications` area, placed once in the layout (they
appear in the window's top-right corner wherever it is). A callback shows
one by setting its `toast` prop:

```python
@app.callback(
    Output("toasts", "toast", allow_duplicate=True),
    Input("save", "n_clicks"),
    prevent_initial_call=True,
)
def saved(_):
    return dc.toast("Saved", subtitle="3 rows updated", kind="success")
```

Toasts stack, and close after `duration` seconds (5 by default; `None` to
stay until closed). `dc.remove_toast(id)` removes one, and a toast with the
id of one showing replaces it. `set_props("toasts", {"toast": dc.toast(...)})`
sends one from any callback without declaring an output.

`StructuredList(data=df.to_dict("records"))` shows rows under column
headings. `columns` relabels them (`{"key": "Heading"}`) or picks and orders
them (`[{"id": "key", "name": "Heading"}]`, as for `DataTable`). With
`selection="single"`, `selected` is the selected row's value in the
`row_key` column, or its index from 0 without one.

### DataTable

`DataTable(data=df.to_dict("records"), columns=[...])` is Carbon's data
table. It sorts, searches and pages the rows in the browser:

```python
dc.DataTable(
    id="people",
    data=df.to_dict("records"),
    columns=[
        {"id": "name", "name": "Name"},
        {"id": "age", "name": "Age"},  # numbers sort by value
        {"id": "team", "name": "Team", "action": True},  # buttons: cell_clicked
    ],
    sortable=True,
    search=True,
    selection="multiple",
    row_key="name",
    batch_actions=dc.Button("Delete", id="delete"),
    page_size=10,
    row_details={"Ann": "Joined in 2021"},
)
```

- `selected` lists the selected rows' `row_key` values (or indices from 0
  without a `row_key`). It survives sorting, paging and new `data`, and a
  callback can set it. The batch bar's Cancel clears it.
- `row_details` is a dict of {row key: content}, text or any components.
  Only rows with an entry can expand. `expanded_rows` follows the user, so
  a callback can fill in details as rows are opened. The search box
  matches details given as text.
- Columns with `"action": True` render their cells as buttons. A click sets
  `cell_clicked` (`{"row", "row_index", "column"}`) and adds one to
  `n_cell_clicks`.
- While a callback updating `data` runs, the rows show as Carbon skeleton
  text.

Coming from `dash_table.DataTable`:

| `DataTable` | `dc.DataTable` |
|---|---|
| `data`, `columns` | the same (plus `action`, `action_label` and `sortable` per column) |
| `sort_action="native"`, `sort_by` | `sortable=True`, `sort_by` (one column) |
| `filter_action="native"`, `filter_query` | `search=True`: one box searching every column |
| `page_size`, `page_current` | the same |
| `row_selectable`, `selected_rows`, `selected_row_ids` | `selection`, `selected` (keys from `row_key`, any column) |
| `active_cell` | `cell_clicked` and `n_cell_clicks`, for action columns |
| `derived_virtual_data`, `derived_viewport_data` | the same |
| `style_*`, `editable`, `export_format` | not available |

Sorting and paging happen in the browser, so all of `data` is sent to it:
comfortable into the tens of thousands of rows.

## Side navigation

`Page(sidebar=dc.SideNav([...]))` adds Carbon's side navigation: shown left
of the content on large screens (from 1056px), and opened from a menu button
in the header on smaller ones. Each `NavItem` is a link, highlighted while
its page is shown. Like `dcc.Link`, it changes the URL without reloading the
page, so it works with Dash Pages, or with a `dcc.Location` callback in a
one-page app.

With [Dash Pages](https://dash.plotly.com/urls), `dc.page_nav_items()` makes
a `NavItem` for each registered page, in the registry's order:

```python
import dash
from dash import Dash
import dash_carbonite as dc

app = Dash(__name__, use_pages=True)
app.layout = dc.Page(
    dash.page_container,
    title="Sales",
    sidebar=dc.SideNav(dc.page_nav_items()),
)
```

Pass it some of `dash.page_registry.values()` to list only those pages, or
write the items yourself: `dc.NavItem("Reports", href="/reports")`.

### Icons and rail mode

`NavItem(icon=)` shows one of Carbon's icons before the label. Get it with
`dc.icon()`, or with Dash Pages, give the page an `icon` and
`page_nav_items()` uses it:

```python
dc.NavItem("Reports", href="/reports", icon=dc.icon("report"))

dash.register_page(__name__, path="/reports", icon="report")
```

`SideNav(rail=True)` collapses the nav to a narrow strip of icons, at every
screen size; it expands over the page on hover or keyboard focus. Give every
item an icon.

`dc.icon_names("chart")` searches the icons' names and aliases;
`dc.icon(name, size=)` takes 16, 20, 24 or 32. An unknown name suggests
close matches. Browse them all in
[Carbon's icon library](https://carbondesignsystem.com/elements/icons/library/).

## License

dash-carbonite is MIT licensed. Its wheel bundles Carbon's web components,
styles and icons (Apache-2.0, IBM), IBM Plex fonts (SIL Open Font License
1.1, IBM), and other open-source libraries; see [NOTICE](https://github.com/etbrand/carbonite/blob/main/py-dash/NOTICE) for their
copyright holders, and [LICENSES/](https://github.com/etbrand/carbonite/tree/main/py-dash/LICENSES) for the license texts.

IBM, Carbon, and IBM Plex are trademarks of IBM Corp. dash-carbonite is not
affiliated with or endorsed by IBM.

## Development

The components are React wrappers in `src/components/`, around the Carbon
setup shared with the R package (`../srcjs/core.js`). Python classes are
generated from them by Dash's `dash-generate-components`. You need Node.js and
[uv](https://docs.astral.sh/uv/).

```sh
cd ../srcjs && npm install   # the shared Carbon code's packages
cd ../py-dash
npm install
uv sync                      # Python environment, with Dash's dev tools
npm run build                # bundle into dash_carbonite/dist/, icon data, then the Python classes
npm test                     # JavaScript tests (Vitest)
uv run pytest                # Python and browser tests (needs Chrome)
uv run python usage.py       # example app
```
