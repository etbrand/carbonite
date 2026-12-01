# carbon_slider ----------------------------------------------------------------

test_that("a value of length two makes a range slider", {
  sl <- carbon_slider("price", "Price", min = 0, max = 1000, value = c(200, 800), step = 10)

  expect_equal(attr_of(sl, "value"), "200")
  expect_equal(attr_of(sl, "value-upper"), "800")
  expect_equal(attr_of(sl, "step"), "10")

  boxes <- find_tags(sl, "cds-slider-input")
  expect_length(boxes, 2)
  # Carbon's two-handle slider: start box in `lower-input`, end box id "upper"
  expect_equal(attr_of(boxes[[1]], "slot"), "lower-input")
  expect_equal(attr_of(boxes[[2]], "id"), "upper")
  expect_equal(attr_of(boxes[[1]], "aria-label"), "Price start")
  expect_equal(attr_of(boxes[[2]], "aria-label"), "Price end")
})

test_that("carbon_slider validates", {
  expect_error(carbon_slider("x", "X", min = 10, max = 1, value = 5), "less than")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = 11), "between")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = c(8, 2)), "in order")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = 1:3), "one number")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = "5"), "one number")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = 5, step = 0), "positive")
  expect_error(carbon_slider("x", "X", min = "0", max = 10, value = 5), "min")
  expect_error(carbon_slider("x", "X", min = 0, max = 10, value = 5, disabled = "no"), "disabled")
})

test_that("update_carbon_slider sends value, limits, and Carbon property names", {
  session <- fake_session()
  msg <- capture_input_message(
    update_carbon_slider("bins", value = 10, min = 0, max = 100, step = 5, label = "Bins", disabled = TRUE, session = session),
    session
  )

  expect_equal(msg$id, "bins")
  expect_equal(msg$message, list(value = 10, min = 0, max = 100, step = 5, labelText = "Bins", disabled = TRUE))

  session <- fake_session()
  msg <- capture_input_message(update_carbon_slider("price", value = c(5, 5), session = session), session)
  expect_equal(msg$message, list(value = list(5, 5)))

  expect_error(update_carbon_slider("x", value = 1:3, session = fake_session()), "one number")
})

# carbon_date_picker -----------------------------------------------------------

test_that("carbon_date_range_picker joins start and end", {
  dp <- carbon_date_range_picker("period", start = "2026-01-01", end = as.Date("2026-03-31"), label_end = "To")

  expect_equal(attr_of(dp, "value"), "2026-01-01/2026-03-31")
  inputs <- find_tags(dp, "cds-date-picker-input")
  expect_equal(vapply(inputs, attr_of, character(1), "kind"), c("from", "to"))
  expect_equal(vapply(inputs, attr_of, character(1), "label-text"), c("Start date", "To"))

  expect_equal(attr_of(carbon_date_range_picker("p", start = "2026-01-01"), "value"), "2026-01-01")
  expect_false(has_attr(carbon_date_range_picker("p"), "value"))
})

test_that("date pickers validate dates", {
  expect_error(carbon_date_picker("d", "D", value = "not a date"), "value")
  expect_error(carbon_date_picker("d", "D", value = c("2026-01-01", "2026-01-02")), "single date")
  expect_error(carbon_date_picker("d", "D", min = "2026-02-01", max = "2026-01-01"), "after")
  expect_error(carbon_date_range_picker("p", start = "2026-02-01", end = "2026-01-01"), "after")
  expect_error(carbon_date_range_picker("p", end = "2026-01-01"), "needs a")
  expect_error(carbon_date_picker("d", "D", date_format = 1), "date_format")
  expect_error(carbon_date_picker("d", "D", size = "xl"))
})

test_that("update_carbon_date_picker sends ISO dates", {
  session <- fake_session()
  msg <- capture_input_message(
    update_carbon_date_picker("due", value = as.Date("2026-05-01"), min = "2026-01-01", max = "2026-12-31", session = session),
    session
  )
  expect_equal(msg$id, "due")
  expect_equal(msg$message, list(value = "2026-05-01", minDate = "2026-01-01", maxDate = "2026-12-31"))

  session <- fake_session()
  msg <- capture_input_message(update_carbon_date_picker("p", value = c("2026-04-01", "2026-06-30"), session = session), session)
  expect_equal(msg$message, list(value = "2026-04-01/2026-06-30"))
})

test_that("update_carbon_date_picker clears with NA or character(0), and validates", {
  for (empty in list(NA, character(0))) {
    session <- fake_session()
    msg <- capture_input_message(update_carbon_date_picker("due", value = empty, session = session), session)
    expect_equal(msg$message, list(value = ""))
  }

  expect_error(update_carbon_date_picker("p", value = c("2026-06-30", "2026-04-01"), session = fake_session()), "in order")
  expect_error(update_carbon_date_picker("p", value = rep("2026-01-01", 3), session = fake_session()), "one date")
  expect_error(update_carbon_date_picker("p", value = "nope", session = fake_session()), "value")
})
