test_that("carbon_popover validates", {
  expect_error(carbon_popover("t", "c", align = "middle"))
  expect_error(carbon_popover("t", "c", open = "yes"), "open")
  expect_error(carbon_popover("t", "c", caret = NA), "caret")
})

test_that("update_carbon_popover sends open", {
  session <- fake_session()
  msg <- capture_input_message(update_carbon_popover("p", open = TRUE, session = session), session)

  expect_equal(msg$id, "p")
  expect_equal(msg$message, list(open = TRUE))
  expect_error(update_carbon_popover("p", open = "yes", session = fake_session()), "open")
})
