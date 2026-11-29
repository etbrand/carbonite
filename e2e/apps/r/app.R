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
      carbon_button("update", "Update")
    ),
    shiny::textOutput("values", container = htmltools::tags$pre)
  )
)

server <- function(input, output, session) {
  # "Nothing chosen" as the contract has it: null for one value, [] for
  # several, "" for text (each package's own tests check its exact values)
  one <- function(x) if (is.null(x) || identical(x, "")) NULL else x
  many <- function(x) I(as.character(x))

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
      clicks = if (is.null(input$update)) 0 else as.integer(input$update)
    )
    jsonlite::toJSON(values, auto_unbox = TRUE, null = "null")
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
  })
}

shiny::shinyApp(ui, server)
