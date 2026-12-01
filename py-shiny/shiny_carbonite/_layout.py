"""Layout and data display: Carbon's grid, and the structured list. The
structured list's selection binding is the R package's (srcjs/bindings/), so
its markup and update message are the same."""

from __future__ import annotations

import math
from typing import Any, Literal, Mapping, Optional, Sequence, Union

from htmltools import Tag, TagAttrValue, TagChild, TagList, tags
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._dependencies import carbon_dependency
from ._utils import build_carbon_tag, check_bool, check_choice

# ------------------------------------------------------------------- data


def table_data(data: object) -> tuple[list[str], list[dict[str, Any]]]:
    """(column names, rows as dicts) from a pandas or polars data frame, a
    list of dicts (records), or a dict of columns."""
    if hasattr(data, "to_dicts") and hasattr(data, "columns"):  # polars
        return [str(c) for c in data.columns], data.to_dicts()  # type: ignore[union-attr]
    if hasattr(data, "to_dict") and hasattr(data, "columns"):  # pandas
        return [str(c) for c in data.columns], data.to_dict("records")  # type: ignore[union-attr]
    if isinstance(data, Mapping):
        columns = [str(c) for c in data]
        lengths = {len(values) for values in data.values()}  # type: ignore[arg-type]
        if len(lengths) > 1:
            raise ValueError("The columns of `data` must all be the same length.")
        n = lengths.pop() if lengths else 0
        return columns, [{c: list(data[c])[i] for c in columns} for i in range(n)]  # type: ignore[index]
    if isinstance(data, Sequence) and not isinstance(data, (str, bytes)) and all(isinstance(row, Mapping) for row in data):
        columns: list[str] = []
        for row in data:
            columns += [str(c) for c in row if str(c) not in columns]
        return columns, [dict(row) for row in data]
    raise TypeError("`data` must be a pandas or polars data frame, a list of dicts (rows), or a dict of columns.")


def cell_text(value: object) -> TagChild:
    """A cell's content as R shows it: text (empty for a missing value;
    numbers as R prints them, 34 rather than 34.0), or tags as they are."""
    if value is None:
        return ""
    if isinstance(value, (Tag, TagList)):
        return value
    if isinstance(value, bool):
        return str(value)
    if isinstance(value, float):
        if math.isnan(value):
            return ""
        return f"{value:.15g}"
    try:
        # pandas' missing values (NA, NaT)
        if value != value:  # noqa: PLR0124
            return ""
    except (TypeError, ValueError):
        pass
    return str(value)


def row_keys(rows: list[dict[str, Any]], row_key: Optional[str]) -> list[str]:
    """Each row's key: its `row_key` value, or its row number (from 1, as in
    R)."""
    if row_key is None:
        return [str(i) for i in range(1, len(rows) + 1)]
    if rows and row_key not in rows[0]:
        raise ValueError("`row_key` must name a column in `data`.")
    keys = [row.get(row_key) for row in rows]
    if any(cell_text(key) == "" for key in keys):
        raise ValueError("`row_key` cannot contain missing values.")
    texts = [str(cell_text(key)) for key in keys]
    if len(set(texts)) != len(texts):
        raise ValueError("`row_key` must contain unique values.")
    return texts


def column_labels(columns: list[str], labels: Optional[Mapping[str, TagChild]]) -> dict[str, TagChild]:
    out: dict[str, TagChild] = {column: column for column in columns}
    if labels is None:
        return out
    unknown = [name for name in labels if name not in out]
    if unknown:
        raise ValueError(f"`columns` must be named by columns of `data`; unknown: {', '.join(unknown)}.")
    out.update(labels)
    return out


# -------------------------------------------------------- structured list


def carbon_structured_list(
    data: object,
    columns: Optional[Mapping[str, TagChild]] = None,
    id: Optional[str] = None,
    selection: Literal["none", "single"] = "none",
    selected: Optional[Union[str, int]] = None,
    row_key: Optional[str] = None,
    condensed: bool = False,
    flush: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon structured list: a simple, read-only layout for a few rows of
    related content. Cells hold text, or tags.

    With ``selection="single"``, the user can select one row, and the list
    is an input: the selected row's ``row_key`` value (a string), or its row
    number (from 1, as in R) without one; None until a row is selected.

    Parameters
    ----------
    data
        A pandas or polars data frame, a list of dicts (rows), or a dict of
        columns. Every column is shown, in order.
    columns
        Column headings, as {column: heading}. Columns not listed use their
        name.
    id
        The list's id; needed with ``selection="single"``.
    selected
        The row selected initially: a ``row_key`` value, or a row number.
    row_key
        A column whose values identify the rows (unique, not missing).
    condensed
        Whether to use less padding.
    flush
        Whether to remove the padding at the start of each row (not with
        selection).
    """
    check_choice(selection, "selection", ("none", "single"))
    check_bool(condensed, "condensed")
    check_bool(flush, "flush")
    selectable = selection == "single"
    if selectable and not isinstance(id, str):
        raise ValueError('`selection="single"` needs an `id`.')
    if selectable and flush:
        raise ValueError('`flush` isn\'t available with `selection="single"`.')

    names, rows = table_data(data)
    keys = row_keys(rows, row_key)
    chosen = [] if selected is None else [str(selected)]
    if chosen and not selectable:
        raise ValueError('`selected` needs `selection` to be "single".')
    if chosen and chosen[0] not in keys:
        raise ValueError(f"`selected` must match a row of `data`: unknown {chosen[0]!r}.")
    labels = column_labels(names, columns)
    name = resolve_id(id) if selectable else None

    header = Tag(
        "cds-structured-list-head",
        Tag("cds-structured-list-header-row", {"selection-name": name}, *[Tag("cds-structured-list-header-cell", labels[c]) for c in names]),
    )
    body = Tag(
        "cds-structured-list-body",
        *[
            Tag(
                "cds-structured-list-row",
                {"selection-name": name, "selection-value": key if selectable else None, "selected": selectable and key in chosen},
                *[Tag("cds-structured-list-cell", cell_text(row.get(c))) for c in names],
            )
            for row, key in zip(rows, keys)
        ],
    )
    return build_carbon_tag(
        "cds-structured-list",
        header,
        body,
        attrs={
            "id": resolve_id(id) if id is not None else None,
            "selection-name": name,
            "condensed": condensed,
            "flush": flush,
            # Marks it for the input binding
            "class": "carbonite-structured-list-input" if selectable else None,
            "data-row-key-type": ("index" if row_key is None else "key") if selectable else None,
            **kwargs,
        },
    )


def update_carbon_structured_list(id: str, selected: Optional[Union[str, int]], session: Optional[Session] = None) -> None:
    """Select a row of a :func:`carbon_structured_list` from the server (its
    ``row_key`` value or row number), or none with None."""
    if selected is not None and not isinstance(selected, (str, int)):
        raise ValueError("`selected` must be a single row (a key or row number), or None.")
    require_active_session(session).send_input_message(id, {"selected": None if selected is None else str(selected)})


# ------------------------------------------------------------------- grid

_SPACING = ("0.125rem", "0.25rem", "0.5rem", "0.75rem", "1rem", "1.5rem", "2rem", "2.5rem", "3rem", "4rem", "5rem", "6rem", "10rem")
_MAX_WIDTHS = {"sm": 4, "md": 8, "lg": 16, "xlg": 16, "max": 16}


def _spacing_token(step: object, arg: str) -> str:
    if isinstance(step, bool) or not isinstance(step, int) or not 1 <= step <= len(_SPACING):
        raise ValueError(f"`{arg}` must be a step of Carbon's spacing scale: a whole number from 1 to 13 (5 is 1rem, 7 is 2rem).")
    return f"var(--cds-spacing-{step:02d}, {_SPACING[step - 1]})"


def _with_classes(tag: Tag, classes: str, style: Optional[str] = None) -> Tag:
    # Carbon's class (and style) first, then the caller's, as R's markup has them
    tag.add_class(classes, prepend=True)
    if style is not None:
        tag.add_style(style, prepend=True)
    return tag


def carbon_grid(*args: TagChild, row_gap: Optional[int] = None, **kwargs: TagAttrValue) -> Tag:
    """Carbon's responsive grid: 16 columns on large screens, 8 on medium,
    4 on small. Put :func:`carbon_column`s in it.

    Parameters
    ----------
    *args
        The grid's content: :func:`carbon_column`s.
    row_gap
        Space between rows: a step of Carbon's spacing scale, 1 to 13.
    **kwargs
        Attributes of the grid's ``<div>``, e.g. ``class_`` or ``style``
        (added to Carbon's).
    """
    style = f"row-gap: {_spacing_token(row_gap, 'row_gap')};" if row_gap is not None else None
    return _with_classes(tags.div(*args, carbon_dependency(), **kwargs), "cds--css-grid", style)


def _column_width(width: object) -> Optional[dict[str, int]]:
    if width is None:
        return None
    breakpoints = list(_MAX_WIDTHS)
    if isinstance(width, Mapping):
        unknown = [bp for bp in width if bp not in _MAX_WIDTHS]
        if unknown:
            raise ValueError(f"Unknown breakpoint(s) in `width`: {', '.join(map(str, unknown))}; valid: {', '.join(breakpoints)}.")
        widths = dict(width)
    elif isinstance(width, int) and not isinstance(width, bool):
        widths = {bp: min(width, most) for bp, most in _MAX_WIDTHS.items()}
    elif isinstance(width, Sequence) and len(width) == len(breakpoints):
        widths = dict(zip(breakpoints, width))
    else:
        raise ValueError('`width` must be a number (width=4), a dict ({"md": 8, "lg": 4}), or five numbers, one per breakpoint.')
    for bp, value in widths.items():
        if value > _MAX_WIDTHS[bp]:
            raise ValueError(f'The "{bp}" grid has only {_MAX_WIDTHS[bp]} columns; `width` asks for {value}.')
    return widths


def carbon_column(*args: TagChild, width: object = None, **kwargs: TagAttrValue) -> Tag:
    """A column of a :func:`carbon_grid`.

    Parameters
    ----------
    *args
        The column's content.
    width
        Grid columns to span: a number (at every breakpoint, up to its
        columns), a dict per breakpoint (``{"md": 8, "lg": 4}``; breakpoints
        ``sm``, ``md``, ``lg``, ``xlg``, ``max``), or five numbers, one per
        breakpoint.
    **kwargs
        Attributes of the column's ``<div>``, e.g. ``class_`` or ``style``
        (added to Carbon's).
    """
    widths = _column_width(width)
    classes = "cds--css-grid-column" + "".join(f" cds--{bp}:col-span-{span}" for bp, span in (widths or {}).items())
    return _with_classes(tags.div(*args, carbon_dependency(), **kwargs), classes)
