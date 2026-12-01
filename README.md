# carbonite

<!-- badges: start -->
[![R-CMD-check](https://github.com/etbrand/carbonite/actions/workflows/R-CMD-check.yaml/badge.svg)](https://github.com/etbrand/carbonite/actions/workflows/R-CMD-check.yaml)
<!-- badges: end -->

IBM's [Carbon Design System](https://www.carbondesignsystem.com/) for
[Shiny](https://shiny.posit.co/) and [Dash](https://plotly.com/dash/) apps. carbonite wraps Carbon's official web
components (`@carbon/web-components`) as inputs, outputs and layouts, without
managing JavaScript dependencies or CDN assets.

[![World Data Dashboard, a carbonite app: a dark Carbon page with side navigation, headline figure tiles, tabs and a searchable table of countries](r-shiny/man/figures/README-demo-glance.webp)](https://evan-brand-worlddata.share.connect.posit.cloud/)

*[World Data Dashboard](https://evan-brand-worlddata.share.connect.posit.cloud/),
built with carbonite ([source](https://github.com/etbrand/worlddata)).*

## Packages

| Package | Directory | Status |
|---|---|---|
| carbonite for R Shiny | [`r-shiny/`](r-shiny/) | Available: see the [R package's README](r-shiny/README.md) |
| carbonite for Dash | [`py-dash/`](py-dash/) | Available: see the [Dash package README](py-dash/README.md) |
| carbonite for Shiny for Python | [`py-shiny/`](py-shiny/) | Available: see the [Shiny Python package README](py-shiny/README.md) |

Install the R package with:

```r
# install.packages("pak")
pak::pak("etbrand/carbonite/r-shiny")
```

## Repository layout

- `r-shiny/` — the R package (`carbonite`).
- `py-dash/` — the Dash package: React wrappers around the Carbon
  components, and the Python package `dash_carbonite`.
- `py-shiny/` — the Python Shiny package `shiny_carbonite`.
- `e2e/` — browser tests shared by the packages: the same scenarios run
  against an R Shiny app and a Dash app ([`e2e/README.md`](e2e/README.md)).
- `srcjs/` — the JavaScript and Sass shared by the packages. `core.js` loads
  Carbon's components, styles and fixes for every package; `carbonite.js`
  adds the Shiny input bindings. `cd srcjs && npm install && npm run build`
  rebuilds the R package's `r-shiny/inst/www/carbon/` bundle.

## License

carbonite is released under the MIT license. It bundles Carbon's web
components, styles and icons (Apache-2.0, IBM), IBM Plex fonts (SIL Open
Font License 1.1, IBM), and other open-source libraries; see
[`r-shiny/inst/COPYRIGHTS`](r-shiny/inst/COPYRIGHTS) (R), 
[`py-dash/NOTICE`](py-dash/NOTICE) (Dash), and [`py-shiny/NOTICE`](py-shiny/NOTICE) (Python Shiny) for their copyright holders and
licenses.

IBM, Carbon, and IBM Plex are trademarks of IBM Corp. carbonite is not
affiliated with or endorsed by IBM.
