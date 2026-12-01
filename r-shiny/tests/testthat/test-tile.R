render <- function(x) as.character(htmltools::renderTags(x)$html)

test_that("carbon_tile(href = ) renders a clickable tile link", {
  html <- render(carbon_tile("Docs", href = "https://example.com", target = "_blank"))

  expect_match(html, "^<cds-clickable-tile ")
  expect_match(html, 'href="https://example.com"', fixed = TRUE)
  expect_match(html, 'target="_blank"', fixed = TRUE)
  expect_false(grepl("<cds-tile", html, fixed = TRUE))
})

test_that("carbon_tile() validates href", {
  expect_error(carbon_tile("x", href = 1), "href")
  expect_error(carbon_tile("x", href = c("a", "b")), "href")
})

test_that("carbon_expandable_tile() validates flags", {
  expect_error(carbon_expandable_tile("S", expanded = "yes"), "expanded")
  expect_error(carbon_expandable_tile("S", interactive = NA), "interactive")
})
