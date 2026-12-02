# Changelog

## 0.1.0 (2026-12-01)

First release: IBM's Carbon Design System for Shiny for Python, the Python
counterpart of the R package [carbonite](https://github.com/etbrand/carbonite/tree/main/r-shiny).
It has every component of the R package, under the same names, with the
same browser side, and is tested against the R package's markup and update
messages.

- **Page and navigation:** `carbon_page()` (header, logo, theme, panels
  routed by the URL's `#hash`), `carbon_sidebar()`, `carbon_nav_item()`,
  `carbon_panel()`.
- **Inputs:** text, text area, password and number inputs, toggle, select,
  dropdown, combo box, multi-select, checkbox and radio groups, slider (and
  range), date, date range and time pickers, content switcher, file
  uploader (through Shiny's own upload), with their `update_carbon_*()`
  functions.
- **Actions:** buttons, menu buttons, overflow menus, and interactive tags.
- **Display:** tabs, tiles, accordion, tags, icons (`carbon_icon()`,
  `carbon_icon_names()`), grid, structured list.
- **Feedback:** modals (`show_carbon_modal()`), toast and inline
  notifications, progress bar and indicator, popover.
- **Data:** `carbon_table()` with `render_carbon_table()` and
  `carbon_table_output()`: sorting, search, paging, row selection, batch
  actions, expandable rows (loaded lazily if needed), clickable cells and a
  loading skeleton.

Python takes `choices` as Shiny for Python does (a list, or a dict of
`{value: label}`) and data as a pandas or polars data frame, records or a
dict of columns. A table column's `formatter` takes a value, and a
`row_details` function the row as a dict. Where R's `...` takes attributes,
Python takes keyword arguments (`class_="wide"`); in the `update_carbon_*()`
functions they set the element's properties (`disabled=True`).

The select, dropdown, combo box, multi-select, and text, text area, password
and number inputs take `hide_label=True`, which hides the label but keeps it
as the input's name for screen readers; it needs a `label`. An `aria_label`
on these inputs raises an error pointing to it, since an attribute on the
Carbon element can't reach the input inside it.
