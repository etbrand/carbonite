# The R Shiny app for the shared browser tests (e2e/tests/). The Dash app
# (e2e/apps/dash/app.py) has the same inputs, ids and behaviour: see
# e2e/README.md for the contract both follow.
#
# Run from r-shiny/ (so its renv library is used), e.g.
#   Rscript -e "shiny::runApp('../e2e/apps/r/app.R', port = 8901)"

# The package from source: runApp() runs this from e2e/apps/r/
pkgload::load_all("../../../r-shiny", quiet = TRUE)

choices <- c(Alpha = "a", Beta = "b", "Gamma, Delta" = "c,d")
more_choices <- c(choices, Epsilon = "e")

ui <- carbon_page(
  title = "carbonite e2e (R)",
  carbon_panel(
    "inputs",
    htmltools::div(
      style = "display: grid; gap: 1.5rem; max-width: 24rem;",
      carbon_text_input("text", "Text"),
      carbon_number_input("number", "Number", min = 0, max = 10, step = 2),
      carbon_toggle("toggle", "Toggle"),
      carbon_select("select", "Select", choices = choices, placeholder = "Choose"),
      carbon_dropdown("dropdown", "Dropdown", choices = choices, placeholder = "Choose"),
      carbon_combobox("combo", "Combo box", choices = choices, placeholder = "Choose"),
      carbon_multiselect("multi", "Multi-select", choices = choices, placeholder = "Choose"),
      carbon_select("region", "Region", choices = choices, hide_label = TRUE),
      carbon_checkbox_group("checks", "Checkboxes", choices = choices),
      carbon_radio_group("radio", "Radio buttons", choices = choices),
      carbon_tabs(
        "tabs",
        carbon_tab("overview", "Overview", htmltools::p("Overview panel")),
        carbon_tab("data", "Data", htmltools::p("Data panel")),
        carbon_tab("admin", "Admin", htmltools::p("Admin panel"), disabled = TRUE)
      ),
      htmltools::div(
        carbon_selectable_tag("sel_tag", "Pinned"),
        carbon_dismissible_tag("dis_tag", "Filter"),
        carbon_operational_tag("op_tag", "Open")
      ),
      carbon_expandable_tile(htmltools::p("Tile summary"), htmltools::p("Tile details"), id = "tile"),
      carbon_accordion(carbon_accordion_item("Details", htmltools::p("Accordion body"), id = "acc_item")),
      carbon_slider("slider", "Slider", min = 0, max = 10, value = 5),
      carbon_slider("range", "Range", min = 0, max = 100, value = c(20, 80)),
      carbon_time_picker("time", "Time"),
      carbon_date_picker("date", "Date"),
      carbon_date_range_picker("dates"),
      carbon_content_switcher(
        "switcher",
        carbon_switch("chart", "Chart", htmltools::p("Chart panel")),
        carbon_switch("table", "Table", htmltools::p("Table panel")),
        carbon_switch("map", "Map", htmltools::p("Map panel"), disabled = TRUE)
      ),
      htmltools::div(
        style = "display: flex; gap: 1rem; align-items: center;",
        carbon_menu_button(
          "menu",
          "Actions",
          carbon_menu_item("edit", "Edit"),
          carbon_menu_item("locked", "Locked", disabled = TRUE),
          carbon_submenu("Export as", carbon_menu_item("csv", "CSV")),
          kind = "tertiary"
        ),
        carbon_overflow_menu(
          "overflow",
          carbon_menu_item("rename", "Rename"),
          carbon_menu_item("delete", "Delete", danger = TRUE)
        )
      ),
      carbon_file_uploader("upload", "Upload", accept = ".csv"),
      carbon_progress_bar("progress", "Progress", value = 30),
      carbon_progress_indicator("steps", "Account", "Details", "Review", clickable = TRUE),
      carbon_popover(carbon_button("help", "Help", kind = "ghost"), htmltools::p("Popover body"), id = "popover"),
      htmltools::div(
        style = "display: flex; gap: 1rem;",
        carbon_button("open_modal", "Open modal", kind = "secondary"),
        carbon_button("notify", "Notify", kind = "secondary")
      ),
      carbon_structured_list(
        data.frame(name = c("Ann", "Bob", "Cy"), role = c("Admin", "Editor", "Viewer")),
        id = "people",
        selection = "single",
        row_key = "name"
      ),
      carbon_button("update", "Update")
    ),
    shiny::textOutput("values", container = htmltools::tags$pre)
  )
)

server <- function(input, output, session) {
  # The menus' inputs are events: count the choices
  menu_count <- shiny::reactiveVal(0)
  shiny::observeEvent(input$menu, menu_count(menu_count() + 1))
  overflow_count <- shiny::reactiveVal(0)
  shiny::observeEvent(input$overflow, overflow_count(overflow_count() + 1))

  # "Nothing chosen" as the contract has it: null for one value, [] for
  # several, "" for text (each package's own tests check its exact values)
  one <- function(x) if (is.null(x) || identical(x, "")) NULL else x
  many <- function(x) I(as.character(x))
  # Dates as "YYYY-MM-DD", null for none
  day <- function(x) if (length(x) == 0 || is.na(x)) NULL else format(x)
  days <- function(x) if (length(x) < 2) list(NULL, NULL) else lapply(x, day)

  output$values <- shiny::renderText({
    values <- list(
      text = if (is.null(input$text)) "" else input$text,
      number = input$number,
      toggle = isTRUE(input$toggle),
      select = one(input$select),
      dropdown = one(input$dropdown),
      combo = one(input$combo),
      multi = many(input$multi),
      checks = many(input$checks),
      radio = one(input$radio),
      tabs = one(input$tabs),
      sel_tag = isTRUE(input$sel_tag),
      dis_tag = isTRUE(input$dis_tag),
      op_tag = if (is.null(input$op_tag)) 0 else as.integer(input$op_tag),
      tile = isTRUE(input$tile),
      acc_item = isTRUE(input$acc_item),
      slider = input$slider,
      range = input$range,
      time = input$time,
      date = day(input$date),
      dates = days(input$dates),
      menu = input$menu,
      menu_count = menu_count(),
      overflow = input$overflow,
      overflow_count = overflow_count(),
      steps = input$steps,
      people = input$people,
      popover = isTRUE(input$popover),
      modal_ok = if (is.null(input$modal_ok)) 0 else as.integer(input$modal_ok),
      upload = input$upload$name,
      upload_text = if (!is.null(input$upload)) paste(readLines(input$upload$datapath, warn = FALSE), collapse = "\n"),
      switcher = one(input$switcher),
      clicks = if (is.null(input$update)) 0 else as.integer(input$update)
    )
    jsonlite::toJSON(values, auto_unbox = TRUE, null = "null")
  })

  # The modal and the toast
  shiny::observeEvent(input$open_modal, {
    show_carbon_modal(carbon_modal(
      htmltools::p("Modal body"),
      title = "Confirm",
      footer = htmltools::tagList(carbon_modal_close_button(), carbon_button("modal_ok", "OK"))
    ))
  })
  shiny::observeEvent(input$modal_ok, remove_carbon_modal())
  shiny::observeEvent(input$notify, {
    show_carbon_notification("Saved", subtitle = "Toast body", kind = "success", duration = NULL)
  })

  # The contract's "update": new values everywhere, and a new choice for the
  # multi-select and radio buttons
  shiny::observeEvent(input$update, {
    update_carbon_text_input("text", value = "Set")
    update_carbon_number_input("number", value = 6)
    update_carbon_toggle("toggle", value = TRUE)
    update_carbon_select("select", selected = "c,d")
    update_carbon_dropdown("dropdown", selected = "b")
    update_carbon_combobox("combo", selected = "b")
    update_carbon_multiselect("multi", choices = more_choices, selected = c("a", "c,d"))
    update_carbon_checkbox_group("checks", selected = "b")
    update_carbon_radio_group("radio", choices = more_choices, selected = "e")
    update_carbon_tabs("tabs", selected = "data")
    update_carbon_tag("sel_tag", selected = TRUE)
    update_carbon_expandable_tile("tile", expanded = TRUE)
    update_carbon_accordion_item("acc_item", open = TRUE)
    update_carbon_slider("slider", value = 8)
    update_carbon_slider("range", value = c(10, 30))
    update_carbon_time_picker("time", value = "14:05")
    update_carbon_date_picker("date", value = "2026-06-15")
    update_carbon_date_picker("dates", value = c("2026-07-01", "2026-07-10"))
    update_carbon_content_switcher("switcher", selected = "table")
    update_carbon_progress_bar("progress", value = 80)
    update_carbon_progress_indicator("steps", current = 3)
    update_carbon_structured_list("people", selected = "Cy")
  })
}

shiny::shinyApp(ui, server)
