# Rendering the cases in cases.json with the R package: sourced by make.R,
# which writes the golden files, and by the R package's
# tests/testthat/test-golden.R, which checks R still renders them (so a
# change to R's markup or messages shows up as a golden-file diff).
#
# JSON can't say everything R needs, so some objects stand for R values:
#   {"carbon_icon": "add"}           carbon_icon("add")
#   {"named": {"Alpha": "a"}}        c(Alpha = "a"), a named vector
#   {"list": {"Group": [...]}}       list(Group = ...), elements converted too
#   {"tag": "p", "text": "Hi"}       htmltools::tags$p("Hi")
#   {"data_frame": {"a": [1, 2]}}    data.frame(a = c(1, 2))
#   {"call": "carbon_switch", "args": {...}}  another carbonite call
#
# An argument named "..." holds positional arguments (a list), spliced in.

as_r <- function(x) {
  if (!is.list(x)) {
    return(x)
  }
  if (!is.null(x$carbon_icon)) {
    return(carbon_icon(x$carbon_icon))
  }
  if (!is.null(x$named)) {
    return(unlist(x$named))
  }
  if (!is.null(x$list)) {
    return(lapply(x$list, as_r))
  }
  if (!is.null(x$data_frame)) {
    # JSON nulls are missing values
    column <- function(values) unlist(lapply(values, function(v) if (is.null(v)) NA else v))
    return(as.data.frame(lapply(x$data_frame, column), stringsAsFactors = FALSE))
  }
  if (!is.null(x$tag)) {
    return(htmltools::tag(x$tag, list(x$text)))
  }
  if (!is.null(x$call)) {
    return(do.call(x$call, r_args(x$args)))
  }
  # A JSON array: an R vector when all its elements are scalars
  if (is.null(names(x)) && all(vapply(x, function(v) !is.list(v) && length(v) == 1, logical(1)))) {
    return(unlist(x))
  }
  lapply(x, as_r)
}

# Arguments for do.call(): "..." spliced in as positional arguments
r_args <- function(args) {
  dots <- if (!is.null(args[["..."]])) lapply(args[["..."]], as_r) else list()
  named <- lapply(args[names(args) != "..."], as_r)
  c(named, unname(dots))
}

# A session that records what update functions send
fake_session <- function() {
  sent <- new.env()
  sent$messages <- list()
  record <- function(message) sent$messages[[length(sent$messages) + 1]] <- message
  list(
    sent = sent,
    ns = function(id) id,
    sendInputMessage = function(inputId, message) record(list(type = "input", id = inputId, message = message)),
    sendCustomMessage = function(type, message) record(list(type = "custom", name = type, message = message))
  )
}

# A case's golden file name and content: the markup it renders
# (<name>.html), or for an update function the messages it sends
# (<name>.json). `tag` is the rendered tag, for further checks.
golden_output <- function(case) {
  args <- r_args(case$args)

  if (isTRUE(case$update)) {
    session <- fake_session()
    do.call(case$r, c(args, list(session = session)))
    list(file = paste0(case$name, ".json"), content = as.character(shiny:::toJSON(session$sent$messages, pretty = TRUE)))
  } else {
    tag <- do.call(case$r, args)
    list(file = paste0(case$name, ".html"), content = as.character(htmltools::renderTags(tag)$html), tag = tag)
  }
}
