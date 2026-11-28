render <- function(x) as.character(htmltools::renderTags(x)$html)

app_div <- function(page) {
  htmltools::tagQuery(page)$find("#carbon-app")$selectedTags()[[1]]
}

# The class of the panel with this id, from a rendered page.
panel_class <- function(page, id) {
  panel <- htmltools::tagQuery(page)$find(paste0("#", id))$selectedTags()[[1]]
  htmltools::tagGetAttribute(panel, "class")
}

test_that("carbon_page() with no content renders an empty page", {
  page <- carbon_page()
  app <- app_div(page)

  expect_s3_class(page, "shiny.tag")
  expect_null(htmltools::tagGetAttribute(app, "data-default-route"))
  expect_match(render(page), '<main id="carbon-main" class="carbon-main carbonite-page__main"></main>', fixed = TRUE)
})

test_that("carbon_page() sets a viewport for phones, in the document head", {
  rendered <- htmltools::renderTags(carbon_page())

  expect_match(
    as.character(rendered$head),
    '<meta name="viewport" content="width=device-width, initial-scale=1"/>',
    fixed = TRUE
  )
  expect_false(grepl("viewport", rendered$html, fixed = TRUE))
})

test_that("carbon_page() titles the browser tab with its title, in the document head", {
  rendered <- htmltools::renderTags(carbon_page(title = "World Data"))

  expect_match(as.character(rendered$head), "<title>World Data</title>", fixed = TRUE)
  expect_false(grepl("<title>", rendered$html, fixed = TRUE))
  # The header still shows it
  expect_match(rendered$html, "World Data", fixed = TRUE)
})

test_that("window_title sets a different tab title, or none", {
  head_of <- function(...) as.character(htmltools::renderTags(carbon_page(...))$head)

  expect_match(head_of(title = "WD", window_title = "World Data Dashboard"), "<title>World Data Dashboard</title>", fixed = TRUE)
  expect_false(grepl("<title>", head_of(title = "WD", window_title = NULL), fixed = TRUE))
  expect_match(head_of(), "<title>Application</title>", fixed = TRUE)
})

test_that("a title that isn't plain text needs a window_title", {
  logo_title <- htmltools::tagList(carbon_icon("earth"), "World Data")

  expect_error(carbon_page(title = logo_title), "window_title")
  expect_match(
    as.character(htmltools::renderTags(carbon_page(title = logo_title, window_title = "World Data"))$head),
    "<title>World Data</title>",
    fixed = TRUE
  )
  expect_error(carbon_page(window_title = c("a", "b")), "single string")
})

test_that("carbon_page() shows non-panel content as is", {
  html <- render(carbon_page(htmltools::h1("Hello"), htmltools::p("World")))

  expect_match(html, "<h1>Hello</h1>", fixed = TRUE)
  expect_match(html, "<p>World</p>", fixed = TRUE)
  expect_false(grepl("data-default-route", html, fixed = TRUE))
})

# The layout classes: .carbonite-page* (shared with the Dash package's Page,
# styled in srcjs/carbonite.scss), with the older .carbon-app* kept
page_classes <- function(page) {
  strsplit(htmltools::tagGetAttribute(app_div(page), "class"), " ", fixed = TRUE)[[1]]
}

test_that("without a sidebar: full-width content and no menu button", {
  page <- carbon_page()

  expect_setequal(page_classes(page), c("carbon-app", "carbonite-page", "carbon-app--no-sidebar"))
  expect_false(grepl("cds-header-menu-button", render(page), fixed = TRUE))
  expect_match(render(page), '<main id="carbon-main" class="carbon-main carbonite-page__main">', fixed = TRUE)
})

test_that("with a sidebar: sidebar layout and a labelled menu button", {
  page <- carbon_page(sidebar = carbon_sidebar(carbon_nav_item("a", "A")))

  expect_setequal(page_classes(page), c("carbon-app", "carbonite-page", "carbonite-page--sidebar"))
  expect_match(
    render(page),
    '<cds-header-menu-button button-label-active="Close menu" button-label-inactive="Open menu">',
    fixed = TRUE
  )
})

test_that("with a rail sidebar: rail layout class and collapse-mode", {
  page <- carbon_page(sidebar = carbon_sidebar(carbon_nav_item("a", "A", icon = "home"), rail = TRUE))
  html <- render(page)

  expect_setequal(
    page_classes(page),
    c("carbon-app", "carbonite-page", "carbonite-page--sidebar", "carbon-app--rail", "carbonite-page--rail")
  )
  expect_match(html, '<cds-side-nav id="carbon-sidebar" collapse-mode="rail">', fixed = TRUE)
})

test_that("carbon_sidebar() puts its links in Carbon's nav list", {
  nav <- carbon_sidebar(carbon_nav_item("a", "A"), carbon_nav_item("b", "B"))

  # The list is the nav's only child, and holds the links
  child_tags <- Filter(function(x) inherits(x, "shiny.tag"), nav$children)
  expect_equal(vapply(child_tags, `[[`, "", "name"), "cds-side-nav-items")
  expect_length(find_tags(nav, "cds-side-nav-items > cds-side-nav-link"), 2)
})

test_that("carbon_sidebar() keeps named arguments as attributes of the nav", {
  nav <- carbon_sidebar(carbon_nav_item("a", "A"), class = "wide", `aria-label` = "Main")

  expect_equal(htmltools::tagGetAttribute(nav, "class"), "wide")
  expect_equal(htmltools::tagGetAttribute(nav, "aria-label"), "Main")
  expect_equal(htmltools::tagGetAttribute(nav, "id"), "carbon-sidebar")
  expect_length(find_tags(nav, "cds-side-nav-items > cds-side-nav-link"), 1)
})

test_that("carbon_sidebar() is not a rail by default and validates rail", {
  html <- render(carbon_sidebar(carbon_nav_item("a", "A")))

  expect_false(grepl("collapse-mode", html, fixed = TRUE))
  expect_error(carbon_sidebar(rail = "yes"), "rail")
})

test_that("carbon_nav_item() puts its icon in the title-icon slot", {
  item <- carbon_nav_item("home", "Home", icon = "home")
  svg <- htmltools::tagQuery(item)$find("svg")$selectedTags()[[1]]

  expect_equal(htmltools::tagGetAttribute(svg, "slot"), "title-icon")
  expect_match(render(item), "</svg>\\s*Home\\s*</cds-side-nav-link>")

  custom <- carbon_nav_item("home", "Home", icon = carbon_icon("home", class = "x"))
  expect_match(render(custom), 'slot="title-icon"', fixed = TRUE)

  expect_false(grepl("<svg", render(carbon_nav_item("home", "Home")), fixed = TRUE))
  expect_error(carbon_nav_item("home", "Home", icon = "not-an-icon"), "Unknown Carbon icon")
})

test_that("the first panel is the default route and starts active", {
  page <- carbon_page(
    htmltools::h1("Always shown"),
    carbon_panel("a", "A"),
    carbon_panel("b", "B")
  )

  expect_match(render(page), 'data-default-route="a"', fixed = TRUE)
  expect_equal(panel_class(page, "a"), "carbon-panel active")
  expect_equal(panel_class(page, "b"), "carbon-panel")
})

test_that("default_route picks the active panel", {
  page <- carbon_page(carbon_panel("a", "A"), carbon_panel("b", "B"), default_route = "b")

  expect_match(render(page), 'data-default-route="b"', fixed = TRUE)
  expect_equal(panel_class(page, "b"), "carbon-panel active")
  expect_equal(panel_class(page, "a"), "carbon-panel")
})

test_that("panels inside a tagList are found", {
  page <- carbon_page(htmltools::tagList(carbon_panel("x", "X"), carbon_panel("y", "Y")))

  expect_match(render(page), 'data-default-route="x"', fixed = TRUE)
  expect_equal(panel_class(page, "x"), "carbon-panel active")
  expect_equal(panel_class(page, "y"), "carbon-panel")
})

test_that("NULL content is ignored", {
  page <- carbon_page(NULL, carbon_panel("a", "A"), NULL)

  expect_equal(panel_class(page, "a"), "carbon-panel active")
})

test_that("carbon_page() validates panels and default_route", {
  expect_error(carbon_page(carbon_panel("a", "1"), carbon_panel("a", "2")), "unique")
  expect_error(carbon_page(carbon_panel("a", "A"), default_route = "zzz"), "default_route")
  expect_error(carbon_page(default_route = "a"), "no panels")
})

test_that("carbon_page puts header_content on the right of the header", {
  page <- carbon_page(
    carbon_panel("home", "Home"),
    header_content = carbon_select("region", choices = c("A", "B"), size = "sm")
  )

  header <- find_tags(page, "cds-header")[[1]]
  area <- find_tags(header, ".carbonite-header-content")
  expect_length(area, 1)
  expect_length(find_tags(area[[1]], "cds-select#region"), 1)
  expect_length(find_tags(carbon_page(carbon_panel("home", "Home")), ".carbonite-header-content"), 0)
})

test_that("the header title is in its own span, with no logo by default", {
  name <- find_tags(carbon_header("Sales"), "cds-header-name")[[1]]

  expect_null(htmltools::tagGetAttribute(name, "class"))
  expect_length(find_tags(name, ".carbonite-header-logo"), 0)
  title <- find_tags(name, "span.carbonite-header-title")
  expect_length(title, 1)
  expect_match(render(title[[1]]), ">Sales</span>", fixed = TRUE)
})

test_that("an icon-name logo renders that icon before the title", {
  name <- find_tags(carbon_header("Sales", logo = "earth--filled"), "cds-header-name")[[1]]

  expect_equal(htmltools::tagGetAttribute(name, "class"), "carbonite-header-name--logo")
  logo <- find_tags(name, "span.carbonite-header-logo")
  expect_length(logo, 1)
  # Decorative: the title names the link
  expect_equal(htmltools::tagGetAttribute(logo[[1]], "aria-hidden"), "true")
  expect_equal(render(logo[[1]]$children), render(carbon_icon("earth--filled", size = 20)))

  # Logo first, then the title
  html <- render(name)
  expect_lt(
    regexpr("carbonite-header-logo", html, fixed = TRUE),
    regexpr("carbonite-header-title", html, fixed = TRUE)
  )
})

test_that("a tag logo is used as is", {
  img <- htmltools::tags$img(src = "logo.png", alt = "", height = 24)
  logo <- find_tags(carbon_header("Sales", logo = img), ".carbonite-header-logo")[[1]]

  expect_equal(render(logo$children), render(img))
})

test_that("logo is validated", {
  expect_error(carbon_header(logo = "not-an-icon-xyz"), "Unknown Carbon icon")
  expect_error(carbon_header(logo = 1), "must be an icon name")
  expect_error(carbon_page(logo = c("a", "b")), "logo")
})

test_that("carbon_page passes logo to the header", {
  page <- carbon_page(carbon_panel("home", "Home"), title = "Sales", logo = "earth--filled")

  header <- find_tags(page, "cds-header")[[1]]
  expect_length(find_tags(header, ".carbonite-header-logo svg"), 1)
  expect_length(find_tags(carbon_page(carbon_panel("home", "Home")), ".carbonite-header-logo"), 0)
})
