# The dependencies' version, part of their URLs: the package's, so that
# after an upgrade browsers load the new files rather than a cached copy
.carbonite_version <- function() {
  unname(getNamespaceVersion("carbonite"))
}

carbon_dependency <- function() {
  htmltools::htmlDependency(
    name = "carbon",
    version = .carbonite_version(),
    src = system.file(
      "www/carbon",
      package = "carbonite"
    ),
    # `defer` so Carbon's elements are defined after the page is parsed:
    # otherwise an element can be upgraded before its children exist, and
    # e.g. `cds-table` caches a null header row and throws on every update.
    script = list(src = "carbonite.min.js", defer = NA),
    stylesheet = "carbonite.min.css"
  )
}

# The page layout CSS for carbon_page(). Its routing between panels is in the
# main bundle (srcjs/carbon-page.js).
carbon_page_dependency <- function() {
  htmltools::htmlDependency(
    name = "carbon-page",
    version = .carbonite_version(),
    src = system.file(
      "www",
      package = "carbonite"
    ),
    stylesheet = "carbon-page.css"
  )
}
