# hide_label: Carbon's `hide-label` attribute, which hides the label but
# keeps it as the input's accessible name
hide_label_inputs <- list(
  carbon_select = function(...) carbon_select("x", choices = c("a", "b"), ...),
  carbon_dropdown = function(...) carbon_dropdown("x", choices = c("a", "b"), ...),
  carbon_combobox = function(...) carbon_combobox("x", choices = c("a", "b"), ...),
  carbon_multiselect = function(...) carbon_multiselect("x", choices = c("a", "b"), ...),
  carbon_text_input = function(...) carbon_text_input("x", ...),
  carbon_password_input = function(...) carbon_password_input("x", ...),
  carbon_textarea = function(...) carbon_textarea("x", ...),
  carbon_number_input = function(...) carbon_number_input("x", ...)
)

test_that("hide_label = TRUE adds Carbon's hide-label, keeping the label", {
  for (name in names(hide_label_inputs)) {
    make <- hide_label_inputs[[name]]

    hidden <- as.character(make(label = "Region", hide_label = TRUE))
    expect_match(hidden, "hide-label[ >]", info = name)
    expect_match(hidden, "(label|label-text|title-text)=\"Region\"", info = name)

    expect_no_match(as.character(make(label = "Region")), "hide-label", info = name)
  }
})

test_that("hide_label needs a label", {
  for (name in names(hide_label_inputs)) {
    make <- hide_label_inputs[[name]]
    expect_error(make(hide_label = TRUE), "needs a `label`", info = name)
    expect_error(make(label = "", hide_label = TRUE), "needs a `label`", info = name)
    expect_error(make(label = "  ", hide_label = TRUE), "needs a `label`", info = name)
    expect_error(make(label = "Region", hide_label = "yes"), "must be `TRUE` or `FALSE`", info = name)
  }
})

test_that("an aria-label in ... is an error pointing to label and hide_label", {
  for (name in names(hide_label_inputs)) {
    make <- hide_label_inputs[[name]]
    expect_error(make(`aria-label` = "Region"), "hide_label = TRUE", info = name)
    expect_error(make(`aria-labelledby` = "heading"), "aria-labelledby", info = name)
  }
  # Named for the function the user called
  expect_error(carbon_select("x", choices = "a", `aria-label` = "Region"), class = "rlang_error")
  err <- tryCatch(carbon_select("x", choices = "a", `aria-label` = "Region"), error = identity)
  expect_match(deparse(conditionCall(err))[[1]], "^carbon_select[(]")
})
