# The R Shiny table app for the shared browser tests (e2e/tests/table.spec.mjs):
# one table with sorting, search, paging, selection with a batch action,
# expandable rows and clickable cells. The Dash app (e2e/apps/dash/table.py)
# has the same table and behaviour: see e2e/README.md.
#
# Run from r-shiny/ (so its renv library is used), e.g.
#   Rscript -e "shiny::runApp('../e2e/apps/r/table.R', port = 8907)"

pkgload::load_all("../../../r-shiny", quiet = TRUE)

# Ages as numbers, so sorting by text would be visibly wrong ("110" < "9");
# details for only some rows
people <- data.frame(
  name = c("Ann", "Bob", "Cy", "Dee", "Eve", "Fay", "Gus", "Hal", "Ivy", "Jon", "Kim", "Lou"),
  age = c(34, 9, 110, 27, 45, 10, 62, 19, 88, 23, 51, 70),
  team = c("Red", "Blue", "Red", "Green", "Blue", "Green", "Red", "Blue", "Green", "Red", "Blue", "Green")
)
notes <- c("Ann's notes", NA, "Cy's notes", rep(NA, 9))

ui <- carbon_page(
  title = "carbonite e2e table (R)",
  carbon_panel(
    "table",
    carbon_table_output("people"),
    carbon_button("select_two", "Select Ann and Cy", kind = "secondary"),
    shiny::textOutput("values", container = htmltools::tags$pre)
  )
)

server <- function(input, output, session) {
  output$people <- render_carbon_table({
    carbon_table(
      people,
      columns = list(
        name = "Name",
        age = "Age",
        team = carbon_table_column("Team", action = TRUE, action_label = "Open team")
      ),
      sortable = TRUE,
      selection = "multiple",
      row_key = "name",
      toolbar = carbon_table_toolbar(
        search = TRUE,
        batch_actions = list(carbon_button("delete", "Delete"))
      ),
      page_size = 5,
      page_sizes = c(5, 10),
      row_details = notes
    )
  })

  # Clicked cells are events: count them
  cell_count <- shiny::reactiveVal(0)
  shiny::observeEvent(input$people_cell_click, cell_count(cell_count() + 1))

  output$values <- shiny::renderText({
    cell <- input$people_cell_click
    values <- list(
      selected = I(as.character(input$people_selected)),
      page_size = input$people_page_size,
      cell = if (!is.null(cell)) list(key = cell$key, column = cell$column),
      cell_count = cell_count(),
      deletes = if (is.null(input$delete)) 0 else as.integer(input$delete)
    )
    jsonlite::toJSON(values, auto_unbox = TRUE, null = "null")
  })

  shiny::observeEvent(input$select_two, {
    update_carbon_table_selection("people", selected = c("Ann", "Cy"))
  })
}

shiny::shinyApp(ui, server)
