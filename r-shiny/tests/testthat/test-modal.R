test_that("carbon_modal() validates", {
  expect_error(carbon_modal(easy_close = "no"), "easy_close")
  expect_error(carbon_modal(size = "xl"))
  expect_error(carbon_modal_close_button(kind = "huge"))
})

test_that("show_carbon_modal() replaces any open modal, then inserts this one", {
  session <- ui_session()
  show_carbon_modal(carbon_modal("Hello", title = "Hi"), session = session)

  expect_length(session$sent, 2)
  expect_equal(session$sent[[1]], list(type = "remove", selector = ".carbon-modal-wrapper", multiple = TRUE))

  insert <- session$sent[[2]]
  expect_equal(insert$type, "insert")
  expect_equal(insert$selector, "body")
  expect_equal(insert$where, "beforeEnd")
  expect_match(insert$html, '^<div class="carbon-modal-wrapper">\\s*<cds-modal open')
})

test_that("show_carbon_modal() only accepts a carbon_modal()", {
  expect_error(show_carbon_modal(htmltools::div("x"), session = ui_session()), "carbon_modal")
  expect_error(show_carbon_modal("x", session = ui_session()), "carbon_modal")
})

test_that("remove_carbon_modal() removes every modal wrapper", {
  session <- ui_session()
  remove_carbon_modal(session = session)

  expect_equal(session$sent, list(list(type = "remove", selector = ".carbon-modal-wrapper", multiple = TRUE)))
})
