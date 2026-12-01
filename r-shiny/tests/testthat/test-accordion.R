render <- function(x) as.character(htmltools::renderTags(x)$html)

test_that("carbon_accordion_item() accepts UI as the title", {
  html <- render(carbon_accordion_item(htmltools::strong("Bold"), "x"))

  expect_match(html, '<span slot="title">\\s*<strong>Bold</strong>\\s*</span>')
})

test_that("carbon_accordion_item() validates flags", {
  expect_error(carbon_accordion_item("T", open = "yes"), "open")
  expect_error(carbon_accordion_item("T", disabled = NA), "disabled")
})

test_that("carbon_accordion() validates its arguments", {
  item <- carbon_accordion_item("A", "a")

  expect_error(carbon_accordion(), "at least one")
  expect_error(carbon_accordion(item, htmltools::p("x")), "carbon_accordion_item")
  expect_error(carbon_accordion(item, "text"), "carbon_accordion_item")
  expect_error(carbon_accordion(item, size = "xl"))
  expect_error(carbon_accordion(item, align = "middle"))
  expect_error(carbon_accordion(item, flush = "no"), "flush")
})
