test_that("carbon_textarea validates", {
  expect_error(carbon_textarea("s", value = 1), "value")
  expect_error(carbon_textarea("s", rows = 0), "rows")
  expect_error(carbon_textarea("s", rows = 2.5), "rows")
  expect_error(carbon_textarea("s", max_count = 0), "max_count")
  expect_error(carbon_textarea("s", max_count = "10"), "max_count")
  expect_error(carbon_textarea("s", count_by = "line"))
})

test_that("update_carbon_textarea sends the text input's message", {
  session <- fake_session()
  msg <- capture_input_message(update_carbon_textarea("s", value = "", rows = 8, session = session), session)

  expect_equal(msg$id, "s")
  expect_equal(msg$message, list(rows = 8, value = ""))
})
