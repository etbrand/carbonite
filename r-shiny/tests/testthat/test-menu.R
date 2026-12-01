# Items ------------------------------------------------------------------------

test_that("carbon_menu_item validates", {
  expect_error(carbon_menu_item(""), "value")
  expect_error(carbon_menu_item(c("a", "b")), "value")
  expect_error(carbon_menu_item(1), "value")
  expect_error(carbon_menu_item("a", disabled = "no"), "disabled")
  expect_error(carbon_menu_item("a", danger = NA), "danger")
  expect_error(carbon_menu_item("a", icon = "not-an-icon"), "Unknown Carbon icon")
})

test_that("carbon_menu_divider and carbon_submenu", {
  expect_equal(carbon_menu_divider()$name, "cds-menu-item-divider")

  sub <- carbon_submenu("Export as", carbon_menu_item("csv", "CSV"), icon = "export")

  expect_equal(sub$name, "cds-menu-item")
  expect_equal(attr_of(sub, "label"), "Export as")
  expect_false(has_attr(sub, "data-value"))

  # Carbon's menu item draws the submenu's cds-menu; the slot takes a group
  group <- find_tags(sub, "cds-menu-item-group")[[1]]
  expect_equal(attr_of(group, "slot"), "submenu")
  expect_equal(attr_of(group, "label"), "Export as")
  expect_equal(attr_of(find_tags(group, "cds-menu-item")[[1]], "data-value"), "csv")
  expect_length(find_tags(sub, "cds-menu"), 0)

  expect_error(carbon_submenu("x", htmltools::div()), "Menu items")
})

# Menu button ------------------------------------------------------------------

test_that("carbon_menu_button options, and items as separate arguments or NULL", {
  mb <- carbon_menu_button(
    "m", "More",
    carbon_menu_item("a"),
    NULL,
    htmltools::tagList(carbon_menu_item("b"), carbon_menu_item("c")),
    kind = "ghost", size = "sm", menu_alignment = "top-end", disabled = TRUE
  )

  expect_equal(attr_of(mb, "kind"), "ghost")
  expect_equal(attr_of(mb, "size"), "sm")
  expect_equal(attr_of(mb, "menu-alignment"), "top-end")
  expect_true(has_attr(mb, "disabled"))
  expect_equal(
    vapply(find_tags(mb, "cds-menu-item"), attr_of, character(1), "data-value"),
    c("a", "b", "c")
  )
})

test_that("menus validate their items", {
  expect_error(carbon_menu_button("m", "M"), "at least one item")
  expect_error(carbon_menu_button("m", "M", htmltools::div()), "Menu items")
  expect_error(carbon_menu_button("m", "M", "text"), "Menu items")
  expect_error(
    carbon_menu_button("m", "M", carbon_menu_item("a"), carbon_submenu("S", carbon_menu_item("a"))),
    "unique"
  )
  expect_error(carbon_menu_button("m", "M", carbon_menu_item("a"), kind = "secondary"))
  expect_error(carbon_menu_button("m", "M", carbon_menu_item("a"), disabled = "no"), "disabled")
})

# Overflow menu ----------------------------------------------------------------

test_that("carbon_overflow_menu validates", {
  expect_error(carbon_overflow_menu("row"), "at least one item")
  expect_error(carbon_overflow_menu("row", carbon_menu_item("a"), icon = "nope"), "Unknown Carbon icon")
})

# Update -----------------------------------------------------------------------

test_that("update_carbon_menu sends label and disabled", {
  session <- fake_session()
  msg <- capture_input_message(update_carbon_menu("m", label = "More", disabled = TRUE, session = session), session)

  expect_equal(msg$id, "m")
  expect_equal(msg$message, list(label = "More", disabled = TRUE))

  session <- fake_session()
  msg <- capture_input_message(update_carbon_menu("m", disabled = FALSE, session = session), session)
  expect_equal(msg$message, list(disabled = FALSE))

  expect_error(update_carbon_menu("m", disabled = "no", session = fake_session()), "disabled")
})
