# The R package's markup for the calls in cases.json, as golden files for
# py-shiny's parity tests (tests/test_parity.py): the Python functions must
# render the same elements and attributes, since the browser side (the
# bindings in srcjs/) is shared and relies on them.
#
# Run from r-shiny/ after changing R's markup, then commit the .html files:
#   Rscript ../py-shiny/tests/golden/make.R

pkgload::load_all(".", quiet = TRUE)

golden <- "../py-shiny/tests/golden"
cases <- jsonlite::read_json(file.path(golden, "cases.json"))

for (case in cases) {
  args <- case$args
  # JSON can't say "an R tag": `{"icon": {"carbon_icon": "add"}}` is one
  args <- lapply(args, function(arg) {
    if (is.list(arg) && !is.null(arg$carbon_icon)) carbon_icon(arg$carbon_icon) else arg
  })
  tag <- do.call(case$r, args)
  html <- as.character(htmltools::renderTags(tag)$html)
  writeLines(html, file.path(golden, paste0(case$name, ".html")), useBytes = TRUE)
}
