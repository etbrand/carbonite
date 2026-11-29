# The R Shiny pages app for the shared browser tests (e2e/tests/pages.spec.mjs):
# a carbon_page() with a side nav and three panels, routed by the URL's #hash.
# The Dash app (e2e/apps/dash/pages.py) has the same pages and behaviour, routed
# by the URL's path: see e2e/README.md. With CARBONITE_RAIL=1, the side nav is
# a rail (for tests/rail.spec.mjs).

pkgload::load_all("../../../r-shiny", quiet = TRUE)

# A page: its heading, then enough content to scroll
page_content <- function(name) {
  htmltools::tagList(
    htmltools::tags$h1(class = "page-heading", name),
    htmltools::div(class = "filler", style = "height: 2500px;", paste(name, "content"))
  )
}

ui <- carbon_page(
  title = "carbonite e2e pages (R)",
  sidebar = carbon_sidebar(
    carbon_nav_item("home", "Home", icon = "home"),
    carbon_nav_item("reports", "Reports", icon = "report"),
    carbon_nav_item("settings", "Settings", icon = "settings"),
    rail = identical(Sys.getenv("CARBONITE_RAIL"), "1")
  ),
  carbon_panel("home", page_content("Home")),
  carbon_panel("reports", page_content("Reports")),
  carbon_panel("settings", page_content("Settings"))
)

shiny::shinyApp(ui, function(input, output, session) {})
