# The R package's markup and update messages for the cases in cases.json, as
# golden files for py-shiny's parity tests (tests/test_parity.py): the Python
# functions must render the same elements and attributes, and send the same
# messages, since the browser side (srcjs/) is shared and relies on them.
#
# Run from r-shiny/ after changing R's markup or messages, or adding cases,
# then commit the golden files:
#   Rscript ../py-shiny/tests/golden/make.R
#
# A case is {name, r, args} (the R function and its arguments; `py`, the
# Python function, defaults to `r`, and `py_args` to `args`), plus
# "update": true for an update function: its golden file is the messages it
# sends (<name>.json) rather than markup (<name>.html).
#
# The cases are rendered by golden.R (which documents the stand-ins cases use
# for R values).

pkgload::load_all(".", quiet = TRUE)

golden <- "../py-shiny/tests/golden"
source(file.path(golden, "golden.R"))
cases <- jsonlite::read_json(file.path(golden, "cases.json"))

for (case in cases) {
  output <- golden_output(case)
  writeLines(output$content, file.path(golden, output$file), useBytes = TRUE)
}
