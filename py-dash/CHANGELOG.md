# Changelog

## 0.1.0 (2026-12-01)

First release: IBM's Carbon Design System for Dash, wrapping Carbon's web
components (`@carbon/web-components`), with the same components as the R
Shiny package [carbonite](https://github.com/etbrand/carbonite/tree/main/r-shiny).

- **Page and navigation:** `Page` (header, logo, theme), `SideNav` and
  `NavItem` (links that move within the app like `dcc.Link`, a collapsible
  rail), with `page_nav_items()` to build the nav from Dash Pages.
- **Inputs:** `TextInput`, `TextArea`, `PasswordInput`, `NumberInput`,
  `Toggle`, `Select`, `Dropdown`, `ComboBox`, `MultiSelect`, `CheckboxGroup`,
  `RadioGroup`, `Slider` (and range), `DatePicker`, `DateRangePicker`,
  `TimePicker`, `ContentSwitcher`, `FileUploader` (like `dcc.Upload`).
- **Actions:** `Button`, `MenuButton`, `OverflowMenu`, and the interactive
  tags (`SelectableTag`, `DismissibleTag`, `OperationalTag`).
- **Display:** `Tile`, `ExpandableTile`, `Accordion`/`AccordionItem`,
  `Tabs`, `Tag`, `Icon` (with `icon()` and `icon_names()` for Carbon's
  icons), `Grid` and `Column`, `StructuredList` (its cells can hold
  components, e.g. links).
- **Feedback:** `Modal`, `Popover`, `InlineNotification`, toast
  notifications (`Notifications` with `toast()` and `remove_toast()`),
  `ProgressBar`, `ProgressIndicator`.
- **Data:** `DataTable`, with sorting, search, paging, row selection by key,
  batch actions, expandable rows, clickable cells (or icon buttons beside
  their values), components in cells, and column formats (`dash_table.Format`),
  using `dash_table.DataTable`'s names where they mean the same thing.

Choice values can be of any type, commas included. The text and choice
inputs take `hide_label`, for an input labelled for screen readers only. Bundled with fixes for
Carbon issues, among them number input editing, range slider dragging,
date picker limits and calendar placement, file type filtering, the data
table's batch Cancel, the multi-select's placeholder (shown only while
nothing is chosen), and the select's hover text (the chosen label, not its
index).
