# carbon_button ---------------------------------------------------------------

test_that("carbon_button accepts any Carbon icon, by name or carbon_icon()", {
  by_name <- find_tags(carbon_button("x", "X", icon = "chevron--down"), "svg")[[1]]
  by_tag <- find_tags(carbon_button("x", "X", icon = carbon_icon("chevron--down")), "svg")[[1]]

  expect_equal(attr_of(by_tag, "slot"), "icon")
  expect_equal(as.character(by_name), as.character(by_tag))
})

test_that("carbon_button rejects unknown icons in R", {
  expect_error(carbon_button("x", "X", icon = "trash"), "trash-can")
  expect_error(carbon_button("x", "X", icon = 1), "icon")
})

test_that("carbon_button validates kind and size", {
  expect_error(carbon_button("x", "X", kind = "loud"))
  expect_error(carbon_button("x", "X", size = "huge"))
})

# carbon_select ---------------------------------------------------------------

test_that("carbon_select marks the selected item and sets value", {
  sel <- carbon_select("fruit", choices = c("a", "b", "c"), selected = "b")

  expect_equal(host_value(sel), "b")
  items <- find_tags(sel, "cds-select-item")
  expect_equal(vapply(items, has_attr, logical(1), "selected"), c(FALSE, TRUE, FALSE))
})

test_that("carbon_select starts on the first choice, like selectInput()", {
  sel <- carbon_select("x", choices = c(One = "one", Two = "two"))

  expect_equal(host_value(sel), "one")
  items <- find_tags(sel, "cds-select-item")
  expect_equal(vapply(items, has_attr, logical(1), "selected"), c(TRUE, FALSE))

  # The first choice of grouped choices, too
  grouped <- carbon_select("g", choices = list(Fruit = c("apple", "pear"), Veg = c("leek", "kale")))
  expect_equal(host_value(grouped), "apple")
})

test_that("carbon_select with a placeholder and no selection starts empty", {
  sel <- carbon_select("x", choices = c("one", "two"), placeholder = "Choose")

  expect_false(has_attr(sel, "value"))
  expect_false(any(vapply(find_tags(sel, "cds-select-item"), has_attr, logical(1), "selected")))

  # An explicit selection still wins over the placeholder
  expect_equal(host_value(carbon_select("x", choices = c("one", "two"), selected = "two", placeholder = "Choose")), "two")
})

# carbon_text_input -----------------------------------------------------------

# carbon_number_input ---------------------------------------------------------

test_that("carbon_number_input validates size", {
  expect_error(carbon_number_input("n", size = "xs"))
})

# carbon_checkbox_group -------------------------------------------------------

# carbon_radio_group ----------------------------------------------------------

# Extra attributes ------------------------------------------------------------

test_that("carbon_select groups list elements with several choices", {
  sel <- carbon_select(
    "region",
    choices = list("Whole world" = "World", Regions = c("Africa", "Asia"), Antarctica = "Antarctica"),
    selected = "Asia"
  )

  # Opening tags in order: World on its own, the group with its two
  # regions, then Antarctica on its own again
  html <- as.character(sel)
  opening <- regmatches(html, gregexpr("<cds-select-item(-group)? [^>]*>", html))[[1]]
  expect_equal(
    sub(" .*", "", opening),
    c("<cds-select-item", "<cds-select-item-group", "<cds-select-item", "<cds-select-item", "<cds-select-item")
  )
  expect_match(html, '<cds-select-item value="0">Whole world</cds-select-item>', fixed = TRUE)

  group <- find_tags(sel, "cds-select-item-group")[[1]]
  expect_equal(attr_of(group, "label"), "Regions")
  items <- find_tags(group, "cds-select-item")
  expect_equal(item_values(sel, items), c("Africa", "Asia"))
  expect_equal(vapply(items, has_attr, logical(1), "selected"), c(FALSE, TRUE))
  expect_equal(host_value(sel), "Asia")
  # Indices run across the groups, in order
  expect_equal(jsonlite::fromJSON(attr_of(sel, "data-values")), c("World", "Africa", "Asia", "Antarctica"))
})

test_that("carbon_select groups need headings", {
  expect_error(carbon_select("x", choices = list("a", c("b", "c"))), "needs a name")
})
