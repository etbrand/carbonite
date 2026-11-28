.sub_id <- function(id, value) {
  paste0(id, "__", gsub("[^A-Za-z0-9_-]", "_", value))
}

# Attach the Carbon JS/CSS bundle so components work outside `carbon_page()`.
# htmltools de-duplicates dependencies by name, so the bundle loads only once.
.with_carbon_dependency <- function(x) {
  htmltools::attachDependencies(x, carbon_dependency(), append = TRUE)
}

.build_carbon_tag <- function(name, attribs) {
  .with_carbon_dependency(htmltools::tag(name, attribs))
}

.normalize_choices <- function(x) {
  if (is.null(names(x))) {
    names(x) <- x
  }
  x
}

# For debugging, prints to stderr so it shows up in the R console
print2 <- function(...) {
  cat(file = stderr(), paste0(..., "\n"))
}

# Value encoding for the choice inputs (select, dropdown, combo box,
# multi-select, checkbox and radio groups), shared with the Dash package (see
# srcjs/controllers/options.js): each item's value is its 0-based index, and
# the element carries the choices' values as JSON in `data-values`. Carbon
# compares values as strings and joins a multi-select's with commas, so this
# lets values contain commas. Values are sent as strings, so the input's
# value is a string, as before.

# The `data-values` attribute: the values as a JSON array of strings
.values_json <- function(values) {
  as.character(jsonlite::toJSON(as.character(unname(values))))
}

# 0-based indices (as strings) of `selected` among `values`
.value_indices <- function(values, selected) {
  if (is.null(selected)) {
    return(character(0))
  }
  index <- match(as.character(selected), as.character(values)) - 1L
  as.character(index[!is.na(index)])
}

# Items for flat `choices`: one `tag_name` element per choice, valued by
# index. `label` is how the item shows its text: as content or an attribute
# (e.g. "label-text"). Returns list(items, values).
.choice_items <- function(
  choices,
  tag_name,
  selected = NULL,
  label = NULL,
  attrs = function(value) list(),
  start = 0L
) {
  choices <- .normalize_choices(choices)
  values <- unname(choices)
  items <- Map(
    function(text, value, index) {
      item_attrs <- c(
        list(value = as.character(index)),
        attrs(value),
        list(selected = if (as.character(value) %in% as.character(selected)) NA)
      )
      if (is.null(label)) {
        htmltools::tag(tag_name, c(item_attrs, list(text)))
      } else {
        item_attrs[[label]] <- text
        htmltools::tag(tag_name, item_attrs)
      }
    },
    names(choices),
    values,
    seq_along(values) - 1L + start
  )
  list(items = unname(items), values = values)
}

# `choices` for an update_carbon_*() message: an ordered list of
# {label, value} (labels needn't be unique); for a select, a group is
# {label, options}. The JS normalises them with normalizeOptions().
.choices_message <- function(choices) {
  options <- function(x) {
    x <- .normalize_choices(x)
    unname(Map(
      function(label, value) list(label = label, value = as.character(value)),
      names(x),
      unname(x)
    ))
  }

  if (!is.list(choices)) {
    return(options(choices))
  }

  labels <- names(choices)
  if (is.null(labels)) {
    labels <- rep("", length(choices))
  }
  unname(lapply(seq_along(choices), function(i) {
    x <- choices[[i]]
    if (is.list(x) || length(x) > 1) {
      list(label = labels[[i]], options = options(unlist(x)))
    } else {
      label <- if (nzchar(labels[[i]])) labels[[i]] else as.character(x)
      list(label = label, value = as.character(x))
    }
  }))
}
