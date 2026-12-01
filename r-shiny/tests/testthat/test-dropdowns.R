# carbon_dropdown -------------------------------------------------------------

# carbon_combobox -------------------------------------------------------------

test_that("carbon_combobox sets its value to the selected choice", {
  expect_equal(host_value(carbon_combobox("x", choices = c("a", "b"), selected = "b")), "b")
  expect_false(has_attr(carbon_combobox("x", choices = c("a", "b")), "value"))
})

# carbon_multiselect ----------------------------------------------------------

test_that("carbon_multiselect sets its value to the selected items' indices", {
  ms <- carbon_multiselect(
    "tags", "Tags",
    choices = c("a", "b", "c"), selected = c("a", "c")
  )

  expect_equal(ms$name, "cds-multi-select")
  expect_equal(attr_of(ms, "value"), "0,2")
  expect_equal(host_value(ms), c("a", "c"))

  items <- find_tags(ms, "cds-multi-select-item")
  expect_length(items, 3)
  expect_equal(vapply(items, has_attr, logical(1), "selected"), c(TRUE, FALSE, TRUE))
})

test_that("carbon_multiselect omits value when nothing is selected", {
  ms <- carbon_multiselect("tags", choices = c("a", "b"))

  expect_false(has_attr(ms, "value"))
  items <- find_tags(ms, "cds-multi-select-item")
  expect_false(any(vapply(items, has_attr, logical(1), "selected")))
})

test_that("carbon_multiselect takes choices containing commas", {
  # Carbon joins the chosen items' values with commas, but they're indices
  ms <- carbon_multiselect("x", choices = c("a,b", "c"), selected = c("a,b", "c"))

  expect_equal(attr_of(ms, "value"), "0,1")
  expect_equal(host_value(ms), c("a,b", "c"))
})
