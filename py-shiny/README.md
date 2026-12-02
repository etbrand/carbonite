# shiny-carbonite

<a href="https://github.com/etbrand/carbonite/actions/workflows/py-shiny.yaml"><img src="https://github.com/etbrand/carbonite/actions/workflows/py-shiny.yaml/badge.svg" alt="Tests"></a>
<a href="https://pypi.org/project/shiny-carbonite/"><img src="https://img.shields.io/pypi/v/shiny-carbonite" alt="PyPI version"></a>
<a href="https://pypi.org/project/shiny-carbonite/"><img src="https://img.shields.io/pypi/pyversions/shiny-carbonite" alt="Python versions"></a>

IBM's [Carbon Design System](https://carbondesignsystem.com/) for
[Shiny for Python](https://shiny.posit.co/py/): Carbon's web components as
Shiny inputs and layouts.

It is the Python counterpart of the R package
[carbonite](https://github.com/etbrand/carbonite), with the same functions
under the same names, and the same browser side: R's docs and examples carry
over by changing `inputId` to `id`.

Install it from PyPI (with pip, or `uv add` in a uv project):

```sh
pip install shiny-carbonite
```

For the latest changes on `main`, not yet released, install the
development build from GitHub instead:

```sh
pip install https://github.com/etbrand/carbonite/releases/download/dev/shiny_carbonite-0.1.1.dev0-py3-none-any.whl
```

(`pip install git+https://...` doesn't work: the package bundles the
output of the repository's JavaScript build, which isn't in git.)

Every component of the R package is here, the data table included, tested
against the R package's markup and messages.

Python takes `choices` the way Shiny for Python does (a list of values, or a
dict of `{value: label}`; for `carbon_select()`, a nested dict is a group),
and a structured list's `data` as a pandas or polars data frame, a list of
dicts or a dict of columns. Otherwise the arguments, inputs and update
functions are R's, including R's numbering: progress steps, and rows without
a `row_key`, count from 1. A few things are more Pythonic:

- `carbon_table()`'s `data` is a data frame, records or a dict of columns, and
  a `row_details` function gets the row as a dict (and its number, with a
  second argument).
- `carbon_table_column(formatter = )` formats each value
  (`lambda x: f"${x:,.2f}"`), where R's takes the whole column.
- A table's `id` is namespaced in a module, like an input's.
- `render_carbon_table` is a decorator, like `render.ui`:

```python
@sc.render_carbon_table
def people():
    return sc.carbon_table(df, sortable=True, selection="multiple", page_size=10)
```

```python
from shiny import App, reactive, render, ui

import shiny_carbonite as sc

app_ui = sc.carbon_page(
    sc.carbon_panel(
        "home",
        sc.carbon_text_input("name", "Your name"),
        sc.carbon_button("greet", "Greet", icon="send"),
        ui.output_text("greeting"),
    ),
    sc.carbon_panel("about", "About this app"),
    title="My app",
    sidebar=sc.carbon_sidebar(
        sc.carbon_nav_item("home", "Home", icon="home"),
        sc.carbon_nav_item("about", "About", icon="information"),
    ),
)


def server(input, output, session):
    @render.text
    @reactive.event(input.greet)
    def greeting():
        return f"Hello, {input.name()}!"


app = App(app_ui, server)
```

`carbon_page()` shows one `carbon_panel()` at a time, chosen by the URL's
`#hash`, which the side navigation's links set; `input.carbon_page()` is the
panel shown.

## Demo app

[World Data Dashboard](https://evan-brand-world-data-py-shiny.share.connect.posit.cloud/) is a larger shiny-carbonite app: country profiles,
charts of social and economic indicators, and comparisons, using data from
the World Bank and Wikidata (source code at
[etbrand/world-data](https://github.com/etbrand/world-data/tree/main/py-shiny)). It uses Carbon's light
theme, and switches to the dark theme in a browser set to dark mode. The same
app is also built with [R Shiny](https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/) and
[Dash](https://evan-brand-world-data-py-dash.share.connect.posit.cloud/).

<a href="https://evan-brand-world-data-py-shiny.share.connect.posit.cloud/"><img src="https://raw.githubusercontent.com/etbrand/carbonite/main/py-shiny/docs/figures/demo-social.webp" alt="The World Data Dashboard's social indicators page in Carbon's light theme: life expectancy and internet use charts in Carbon tiles" width="100%"></a>

## Development

From a clone of the repository, build the shared bundle (it is copied into
this package), then install and test:

```sh
cd srcjs && npm install && npm run build && cd ../py-shiny
uv sync
uv run pytest
uv run shiny run app.py
```

`tests/test_parity.py` checks that each function renders the same markup as
the R package's, and each update function sends the same messages (the
golden files in `tests/golden/`, made by `tests/golden/make.R`). The shared
browser tests in `e2e/` use the components in a real app.

## License

MIT, with bundled third-party code, fonts and artwork under their own
licenses: see `NOTICE`.
