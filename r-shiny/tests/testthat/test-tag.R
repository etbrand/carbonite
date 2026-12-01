# carbon_tag -------------------------------------------------------------------

test_that("carbon_tag validates", {
  expect_error(carbon_tag("x", type = "orange"))
  expect_error(carbon_tag("x", size = "xl"))
  expect_error(carbon_tag("x", disabled = "no"), "disabled")
})

test_that("Carbon doesn't show icons on small tags, so warn", {
  expect_warning(carbon_tag("x", size = "sm", icon = "add"), "sm")
  expect_no_warning(carbon_tag("x", size = "sm"))
})

test_that("carbon_tag(dismissible = TRUE) still makes a dismissible tag", {
  tg <- carbon_tag("Filter: active", type = "blue", id = "f", dismissible = TRUE)

  expect_equal(tg$name, "cds-dismissible-tag")
  expect_equal(attr_of(tg, "id"), "f")
  expect_equal(attr_of(tg, "text"), "Filter: active")
  expect_equal(attr_of(tg, "type"), "blue")
})

# Interactive variants ---------------------------------------------------------

test_that("carbon_dismissible_tag takes a single string", {
  expect_error(carbon_dismissible_tag("f", htmltools::strong("x")), "single string")
})

test_that("carbon_selectable_tag validates selected", {
  expect_error(carbon_selectable_tag("r", "R", selected = NA), "selected")
})

# update_carbon_tag ------------------------------------------------------------

test_that("update_carbon_tag sends Carbon property names", {
  session <- fake_session()
  msg <- capture_input_message(
    update_carbon_tag("t", label = "New", type = "red", selected = TRUE, disabled = FALSE, session = session),
    session
  )

  expect_equal(msg$id, "t")
  expect_equal(msg$message, list(text = "New", type = "red", selected = TRUE, disabled = FALSE))
})

test_that("update_carbon_tag sends only what changed, and validates", {
  session <- fake_session()
  msg <- capture_input_message(update_carbon_tag("t", selected = FALSE, session = session), session)
  expect_equal(msg$message, list(selected = FALSE))

  expect_error(update_carbon_tag("t", type = "orange", session = fake_session()))
  expect_error(update_carbon_tag("t", selected = "yes", session = fake_session()), "selected")
  expect_error(update_carbon_tag("t", disabled = NA, session = fake_session()), "disabled")
  expect_error(update_carbon_tag("t", label = c("a", "b"), session = fake_session()), "single string")
})
