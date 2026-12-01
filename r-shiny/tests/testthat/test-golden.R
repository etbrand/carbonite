# The markup and update messages of the cases in py-shiny/tests/golden/
# (cases.json): R must still render each case's golden file, so a change to
# R's markup or messages is a golden-file diff, reviewed and committed with
# `Rscript ../py-shiny/tests/golden/make.R` (and Shiny for Python's parity
# tests then check it renders the same). These stand in for tests that
# repeat a component's markup attribute by attribute.
#
# The golden files are in the repository, outside the R package: R CMD check
# runs these tests from a copy of the package, where they're skipped (the
# R-CMD-check workflow checks the golden files separately).
golden_dir <- test_path("..", "..", "..", "py-shiny", "tests", "golden")

golden_cases <- function() {
  skip_if_not(dir.exists(golden_dir), "needs the repository's py-shiny/tests/golden")
  # golden.R's helpers in their own environment (it has its own fake_session())
  env <- new.env(parent = environment())
  sys.source(file.path(golden_dir, "golden.R"), envir = env)
  list(env = env, cases = jsonlite::read_json(file.path(golden_dir, "cases.json")))
}

read_golden <- function(file) {
  paste(readLines(file.path(golden_dir, file), warn = FALSE, encoding = "UTF-8"), collapse = "\n")
}

test_that("R renders every case's golden file", {
  golden <- golden_cases()

  for (case in golden$cases) {
    output <- golden$env$golden_output(case)
    actual <- paste(strsplit(output$content, "\r?\n")[[1]], collapse = "\n")
    expect_identical(
      actual,
      read_golden(output$file),
      label = paste0(case$name, ": R's output"),
      expected.label = paste0("the golden file ", output$file, " (rerun make.R if the change is meant)")
    )
  }
})

test_that("every component attaches the Carbon bundle", {
  # So it works outside carbon_page(), e.g. in renderUI() or R Markdown.
  # Except an icon (a plain inline SVG, needing no Carbon element) and a
  # panel (a plain div, only meaningful in carbon_page(), which attaches it)
  golden <- golden_cases()
  needs_bundle <- function(case) !isTRUE(case$update) && !case$r %in% c("carbon_icon", "carbon_panel")

  for (case in Filter(needs_bundle, golden$cases)) {
    tag <- golden$env$golden_output(case)$tag
    names <- vapply(htmltools::findDependencies(tag), `[[`, "", "name")
    expect_true("carbon" %in% names, label = paste(case$name, "attaches the carbon dependency"))
  }
})
