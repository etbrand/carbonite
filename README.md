# carbonite

<!-- badges: start -->
[![R-CMD-check](https://github.com/etbrand/carbonite/actions/workflows/R-CMD-check.yaml/badge.svg)](https://github.com/etbrand/carbonite/actions/workflows/R-CMD-check.yaml)
[![Dash tests](https://github.com/etbrand/carbonite/actions/workflows/py-dash.yaml/badge.svg)](https://github.com/etbrand/carbonite/actions/workflows/py-dash.yaml)
[![Shiny for Python tests](https://github.com/etbrand/carbonite/actions/workflows/py-shiny.yaml/badge.svg)](https://github.com/etbrand/carbonite/actions/workflows/py-shiny.yaml)
[![shiny-carbonite on PyPI](https://img.shields.io/pypi/v/shiny-carbonite?label=shiny-carbonite)](https://pypi.org/project/shiny-carbonite/)
[![dash-carbonite on PyPI](https://img.shields.io/pypi/v/dash-carbonite?label=dash-carbonite)](https://pypi.org/project/dash-carbonite/)
<!-- badges: end -->

IBM's [Carbon Design System](https://www.carbondesignsystem.com/) for
[Shiny](https://shiny.posit.co/) and [Dash](https://plotly.com/dash/) apps. carbonite wraps Carbon's official web
components (`@carbon/web-components`) as inputs, outputs and layouts, without
managing JavaScript dependencies or CDN assets.

[![An animated walkthrough of the World Data Dashboard, a carbonite app: its overview page with headline figure tiles and a table of countries, then pages of charts of social and economic indicators and a comparison bubble chart, a search of the table for Brazil and its country profile in a modal, and finally the same overview in dark mode](pages/figures/demo-walkthrough.webp)](https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/)

*World Data Dashboard, built with carbonite in each framework:
[R Shiny](https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/),
[Shiny for Python](https://evan-brand-world-data-py-shiny.share.connect.posit.cloud/) and
[Dash](https://evan-brand-world-data-py-dash.share.connect.posit.cloud/)
([source](https://github.com/etbrand/world-data)). It uses Carbon's light theme, and switches to the
dark theme in a browser set to dark mode, as at the end of the animation.*

<p>
  <a href="https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/"><img src="r-shiny/man/figures/README-demo-economic.webp" width="49%" alt="The World Data Dashboard's economic indicators page in Carbon's light theme: a treemap of economies and a chart of inflation"></a>
  <a href="https://evan-brand-world-data-r-shiny.share.connect.posit.cloud/"><img src="pages/figures/demo-profile.webp" width="49%" alt="A country profile in a Carbon modal: Brazil's flag, key facts in a table, and an overview from Wikipedia"></a>
</p>

## Packages

| Package | Directory | Status |
|---|---|---|
| carbonite for R Shiny | [`r-shiny/`](r-shiny/) | Available: see the [R package's README](r-shiny/README.md) |
| carbonite for Dash | [`py-dash/`](py-dash/) | Available: see the [Dash package README](py-dash/README.md) |
| carbonite for Shiny for Python | [`py-shiny/`](py-shiny/) | Available: see the [Shiny Python package README](py-shiny/README.md) |

## Installation

**R Shiny** (not on CRAN yet: from GitHub)

```r
# install.packages("pak")
pak::pak("etbrand/carbonite/r-shiny")
```

**Shiny for Python** ([PyPI](https://pypi.org/project/shiny-carbonite/))

```sh
pip install shiny-carbonite
```

**Dash** ([PyPI](https://pypi.org/project/dash-carbonite/))

```sh
pip install dash-carbonite
```

In a uv project, use `uv add`. For changes on `main` that aren't released
yet, the [`dev` release](https://github.com/etbrand/carbonite/releases/tag/dev)
has development builds of the Python packages' wheels, to `pip install` by
their URL. (`pip install git+https://...` doesn't work for the Python
packages: they bundle the output of the JavaScript build, which isn't in
git.)

## Repository layout

- `r-shiny/` — the R package (`carbonite`).
- `py-dash/` — the Dash package: React wrappers around the Carbon
  components, and the Python package `dash_carbonite`.
- `py-shiny/` — the Python Shiny package `shiny_carbonite`.
- `e2e/` — browser tests shared by the packages: the same scenarios run
  against an R Shiny app, a Shiny for Python app and a Dash app
  ([`e2e/README.md`](e2e/README.md)).
- `srcjs/` — the JavaScript and Sass shared by the packages. `core.js` loads
  Carbon's components, styles and fixes for every package; `carbonite.js`
  adds the Shiny input bindings. `cd srcjs && npm install && npm run build`
  rebuilds the R package's `r-shiny/inst/www/carbon/` bundle and copies it,
  with the icon data, into the Shiny for Python package. The Dash package
  builds its own bundle from `py-dash/` (`npm run build` there).

## License

carbonite is released under the MIT license. It bundles Carbon's web
components, styles and icons (Apache-2.0, IBM), IBM Plex fonts (SIL Open
Font License 1.1, IBM), and other open-source libraries; see
[`r-shiny/inst/COPYRIGHTS`](r-shiny/inst/COPYRIGHTS) (R), 
[`py-dash/NOTICE`](py-dash/NOTICE) (Dash), and [`py-shiny/NOTICE`](py-shiny/NOTICE) (Python Shiny) for their copyright holders and
licenses.

IBM, Carbon, and IBM Plex are trademarks of IBM Corp. carbonite is not
affiliated with or endorsed by IBM.
