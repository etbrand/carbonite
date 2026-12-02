# carbonite (development version)

* `carbon_page()`'s navigation keeps the app's own address on Posit Connect
  and Shiny Server, which give the page a `<base>` for the session's worker:
  moving to another panel, or opening a nav link in a new tab, gave the
  worker's URL (`/_w_<id>/#social`) instead of the app's (`/#social`).
* Hovering a `carbon_select()` shows the chosen option's label, not its index
  (Carbon showed the value, which is the item's position).
* `carbon_select()`, `carbon_dropdown()`, `carbon_combobox()`,
  `carbon_multiselect()`, `carbon_text_input()`, `carbon_textarea()`,
  `carbon_password_input()` and `carbon_number_input()` gain `hide_label`:
  `TRUE` hides the label visually but keeps it as the input's name for screen
  readers (Carbon's `hide-label`). It needs a `label`. An `aria-label` (or
  `aria-labelledby`) passed to these inputs through `...` is now an error
  pointing to `label` and `hide_label`: it sat on the Carbon element and
  never reached the input inside it, leaving the input unnamed.
* The bundled JavaScript and CSS are served under the package's version, so
  browsers load the new files after an upgrade rather than a cached copy.
* `carbon_multiselect()` shows its `placeholder` only while nothing is
  chosen, as documented: Carbon showed it next to the count of chosen options.
* `carbon_page()` and `carbon_header()` gain `logo`: a Carbon icon name or a
  tag (an SVG or `img()`) shown before the title. On small screens the header
  shows only the logo. The header title now stays on one line, clipping
  instead of wrapping when the header is narrow.
* `carbon_sidebar()` puts its links in Carbon's nav list
  (`cds-side-nav-items`), so screen readers announce them as a list of
  links. Named arguments are still attributes of the `cds-side-nav`.
* `carbon_tabs()` is now an input: `input$<input_id>` is the selected tab's
  value. New `update_carbon_tabs()` selects a tab from the server.
* `carbon_expandable_tile()` and `carbon_accordion_item()` with an `id` are
  now inputs: `input$<id>` is `TRUE` while the tile is expanded or the item
  is open. New `update_carbon_expandable_tile()` and
  `update_carbon_accordion_item()` change them from the server.
* `carbon_multiselect()` and `update_carbon_multiselect()` take choices whose
  values contain commas. The choice inputs (`carbon_select()`,
  `carbon_dropdown()`, `carbon_combobox()`, `carbon_multiselect()`,
  `carbon_checkbox_group()`, `carbon_radio_group()`) now value their items by
  position and keep the choices' values in a `data-values` attribute; inputs
  still return the values as strings.
* `update_carbon_*()` functions with `choices` keep choices whose labels are
  the same (they used to lose all but one), and `update_carbon_select()` can
  update grouped choices, as `carbon_select()` takes them.
* `carbon_combobox()` filters its choices as the user types, showing only
  those that match (it used to only highlight the first match).
* `carbon_combobox()` reports clearing by deleting the text: the input becomes
  `""` once the list closes. It used to keep the last choice.
* Dragging a `carbon_slider()` handle keeps going when the pointer strays off
  the slider, until it's released, as with a native slider. Carbon ended the
  drag as soon as the pointer left the slider's thin strip, so a quick drag
  to the end of the track could stop short of it.
* A `carbon_date_picker()` or `carbon_date_range_picker()` near the bottom of
  the window opens its calendar above the date box when it doesn't fit below.
  Carbon always opened it below, running off the page, so its last rows
  couldn't be reached.
* `carbon_file_uploader(accept = )` matches file types as a browser does.
  Carbon compared them exactly, so a wildcard such as `"image/*"` (as in the
  function's own example) rejected every file, and an extension matched only
  in the same case (`".jpg"` rejected `photo.JPG`); the files were silently
  ignored.
* `carbon_overflow_menu()` shows its icon. Carbon drew the button's icon in
  white on a transparent background, so on a light page the menu was an
  invisible (though clickable) square.
* Pressing Escape closes a `carbon_popover()` straight after its trigger was
  clicked. Carbon only closed it on Escape when focus was in its content.
* The batch actions bar's Cancel clears a `carbon_table()`'s whole selection.
  Carbon cleared it by clicking the header checkbox, so in a paginated table
  with the selected rows on another page, Cancel left them selected (and
  could select the current page instead).
* `carbon_table()` shows a missing value as an empty cell, as
  `carbon_structured_list()` does. It used to show the text `NA`.
* `carbon_table_column()` without a `label` is headed by the column's name,
  as documented. It used to leave the heading empty.
* `carbon_number_input()`: deleting a number one character at a time works
  again. Carbon rewrote the text as the user typed, moving the cursor to the
  start, so after "4.5" and a backspace, further backspaces did nothing.
* A combo box list that's short enough to lose its scrollbar no longer shows
  a stray horizontal scrollbar.
* On small screens, choosing a page in the side navigation closes it (it
  opens over the content). A Ctrl/Cmd-click on a `carbon_nav_item()` opens
  the page in a new tab, leaving this one as it is.
* The header's menu button has labels for screen readers ("Open menu",
  "Close menu").
* `carbon_page()`'s layout CSS is now in the main stylesheet, shared with the
  Dash package: the page also has the classes `carbonite-page`,
  `carbonite-page--sidebar`, `carbonite-page--rail` and
  `carbonite-page__main` (the `carbon-app` ones are kept).
* The side navigation highlights the `carbon_nav_item()` for the panel being
  shown, as Carbon's UI shell does, following clicks, back/forward and
  links to a `#route`.

# carbonite 0.1.0

* Initial CRAN submission.

## Layout

* `carbon_page()`: an application shell with a header, optional side
  navigation (`carbon_sidebar()`, `carbon_nav_item()`, with icons and a
  collapsible rail), and `carbon_panel()`s switched by URL routing.
* `carbon_grid()` and `carbon_column()` for Carbon's responsive grid.
* `carbon_tabs()`, `carbon_accordion()`, `carbon_tile()`,
  `carbon_expandable_tile()`, and `carbon_content_switcher()`.

## Inputs

* Text: `carbon_text_input()`, `carbon_password_input()`,
  `carbon_textarea()`, and `carbon_number_input()`.
* Choices: `carbon_select()`, `carbon_dropdown()`, `carbon_combobox()`,
  `carbon_multiselect()`, `carbon_radio_group()`, `carbon_checkbox_group()`,
  `carbon_toggle()`, and selectable `carbon_structured_list()`s.
* `carbon_slider()`, with a two-handle range mode.
* `carbon_date_picker()`, `carbon_date_range_picker()`, and
  `carbon_time_picker()`.
* `carbon_file_uploader()`, using Shiny's own file upload.
* Actions: `carbon_button()`, `carbon_menu_button()`,
  `carbon_overflow_menu()`, and interactive tags
  (`carbon_dismissible_tag()`, `carbon_selectable_tag()`,
  `carbon_operational_tag()`).
* `update_carbon_*()` functions change inputs from the server.

## Data tables

* `carbon_table()`, `carbon_table_output()`, and `render_carbon_table()`:
  sorting by value, search, row selection with batch actions, pagination,
  expandable rows, and a loading skeleton.

## Feedback and overlays

* `show_carbon_modal()` with `carbon_modal()`.
* `show_carbon_notification()` (toasts) and `carbon_inline_notification()`.
* `carbon_progress_bar()` and `carbon_progress_indicator()`.
* `carbon_popover()` and `carbon_tag()`.

## Icons

* `carbon_icon()` gives any of the Carbon icons as inline SVG, and
  `carbon_icon_names()` searches them.

## Bundled Carbon fixes

Carbon's web components are bundled with fixes for issues that affect them in
Shiny, including date picker minimum and maximum dates, dragging the upper
handle of a range slider, and search in tables where only some rows can be
expanded.
