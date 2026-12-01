test_that("carbon_toggle validates its arguments", {
  expect_error(carbon_toggle("x", value = "yes"), "value")
  expect_error(carbon_toggle("x", value = NA), "value")
  expect_error(carbon_toggle("x", size = "lg"))
})

test_that("update_carbon_toggle maps arguments to properties", {
  session <- fake_session()
  msg <- capture_input_message(
    update_carbon_toggle(
      "tg", value = FALSE, label = "Wi-Fi", on_label = "Yes", off_label = "No",
      disabled = TRUE, session = session
    ),
    session
  )

  expect_equal(msg$id, "tg")
  expect_equal(
    msg$message,
    list(disabled = TRUE, toggled = FALSE, labelText = "Wi-Fi", labelA = "Yes", labelB = "No")
  )
})

test_that("update_carbon_toggle sends only what changed, and validates value", {
  session <- fake_session()
  msg <- capture_input_message(update_carbon_toggle("tg", value = TRUE, session = session), session)
  expect_equal(msg$message, list(toggled = TRUE))

  expect_error(update_carbon_toggle("tg", value = "on", session = fake_session()), "value")
})
