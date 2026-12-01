test_that("carbon_password_input validates", {
  expect_error(carbon_password_input("pw", value = 1), "value")
  expect_error(carbon_password_input("pw", autocomplete = NA), "autocomplete")
  expect_error(carbon_password_input("pw", size = "xl"))
})

test_that("update_carbon_password_input sends the text input's message", {
  session <- fake_session()
  msg <- capture_input_message(
    update_carbon_password_input("pw", value = "", helper_text = "Try again", disabled = TRUE, session = session),
    session
  )

  expect_equal(msg$id, "pw")
  expect_equal(msg$message, list(disabled = TRUE, value = "", helperText = "Try again"))
})
