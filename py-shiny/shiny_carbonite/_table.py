"""The data table: carbon_table(), its columns and toolbar, and
carbon_table_output() / render_carbon_table(). Its browser side (sorting,
search, paging, selection, clickable cells, lazy details, the loading
skeleton) is the R package's (srcjs/), so the markup and messages are the
same."""

from __future__ import annotations

import datetime
import inspect
import itertools
import math
import weakref
from dataclasses import dataclass, field
from typing import Any, Callable, Literal, Mapping, Optional, Sequence

from htmltools import Tag, TagAttrValue, TagChild, TagList, tags
from shiny import reactive, render, ui
from shiny.module import ResolvedId, resolve_id
from shiny.session import Session, get_current_session, require_active_session, session_context

from ._icons import carbon_icon, check_icon_name
from ._layout import cell_text, row_keys, table_data
from ._utils import build_carbon_tag, check_bool, check_choice

TABLE_SIZES = ("md", "xs", "sm", "lg", "xl")

# ---------------------------------------------------------------- columns


@dataclass
class CarbonTableColumn:
    """A column's settings for :func:`carbon_table`, made by
    :func:`carbon_table_column`."""

    label: Optional[TagChild] = None
    sortable: Optional[bool] = None
    formatter: Optional[Callable[[Any], Any]] = None
    action: bool = False
    action_icon: Optional[str] = None
    action_label: str = "Open"


def carbon_table_column(
    label: Optional[TagChild] = None,
    sortable: Optional[bool] = None,
    formatter: Optional[Callable[[Any], Any]] = None,
    action: bool = False,
    action_icon: Optional[str] = None,
    action_label: str = "Open",
) -> CarbonTableColumn:
    """A column's settings for :func:`carbon_table`'s ``columns``.

    Parameters
    ----------
    label
        The heading. Defaults to the column's name.
    sortable
        Whether it can be sorted. Defaults to the table's ``sortable``.
    formatter
        A function of a value, giving what the cell shows (text or tags),
        e.g. ``lambda x: f"${x:,.2f}"``. (R's takes the whole column.) Numeric
        and date columns still sort by their values.
    action
        Whether each cell is a button: clicks set ``input.<id>_cell_click()``
        to ``{"row", "key", "column"}``, every time.
    action_icon
        An icon for an icon-only button after the cell's text (implies
        ``action``).
    action_label
        The icon button's label, for screen readers and its tooltip.
    """
    if formatter is not None and not callable(formatter):
        raise TypeError("`formatter` must be a function or None.")
    check_bool(action, "action")
    if action_icon is not None:
        check_icon_name(action_icon, arg="action_icon")
        if not isinstance(action_label, str) or not action_label:
            raise ValueError("`action_label` must be a single, non-empty string.")
        action = True
    return CarbonTableColumn(label, sortable, formatter, action, action_icon, action_label)


def _normalize_columns(names: list[str], columns: Optional[Mapping[str, Any]], sortable: bool) -> dict[str, CarbonTableColumn]:
    columns = dict(columns or {})
    unknown = [name for name in columns if name not in names]
    if unknown:
        raise ValueError(f"Unknown column(s): {', '.join(unknown)}")
    out = {}
    for name in names:
        column = columns.get(name, name)
        if not isinstance(column, CarbonTableColumn):
            column = carbon_table_column(label=column)
        if column.label is None:
            column = CarbonTableColumn(name, column.sortable, column.formatter, column.action, column.action_icon, column.action_label)
        if column.sortable is None:
            column = CarbonTableColumn(column.label, sortable, column.formatter, column.action, column.action_icon, column.action_label)
        out[name] = column
    return out


# ------------------------------------------------------------- sort values

_EPOCH = datetime.datetime(1970, 1, 1, tzinfo=datetime.timezone.utc)


def _missing(value: object) -> bool:
    if value is None:
        return True
    try:
        return bool(value != value)  # NaN, pandas NA/NaT
    except (TypeError, ValueError):
        return False


def _sortable_number(value: object) -> Optional[float]:
    """A value as the number the browser sorts it by (as R's .sort_values()
    makes them): numbers, logicals, dates (days since 1970) and date-times
    (seconds since 1970). None for a value that isn't one of those."""
    if isinstance(value, bool):
        return float(value)
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, datetime.datetime):
        moment = value if value.tzinfo is not None else value.replace(tzinfo=datetime.timezone.utc)
        return (moment - _EPOCH).total_seconds()
    if isinstance(value, datetime.date):
        return float((value - datetime.date(1970, 1, 1)).days)
    return None


def _sort_values(values: list[object]) -> Optional[list[Optional[str]]]:
    """Each value's `data-sort-value` for a column that sorts by value, or
    None for a column that sorts by its text. Missing values have none."""
    present = [v for v in values if not _missing(v)]
    if not present or any(_sortable_number(v) is None for v in present):
        return None
    # %.17g round-trips doubles exactly, as in R
    return [None if _missing(v) else format(_sortable_number(v), ".17g") for v in values]


# ---------------------------------------------------------------- details


def _empty_details(value: object) -> bool:
    """No details for a row: None, NaN, or ""."""
    if value is None:
        return True
    if isinstance(value, (Tag, TagList)):
        return False
    if isinstance(value, float) and math.isnan(value):
        return True
    return isinstance(value, str) and value == ""


def _call_row_details(fn: Callable[..., Any], rows: list[dict[str, Any]], i: int) -> Any:
    """Call a row_details function for row `i` (from 1): with the row (a dict),
    and also its row number if the function takes a second argument."""
    try:
        params = inspect.signature(fn).parameters.values()
        takes_two = sum(p.kind in (p.POSITIONAL_ONLY, p.POSITIONAL_OR_KEYWORD) for p in params) >= 2 or any(
            p.kind == p.VAR_POSITIONAL for p in params
        )
    except (TypeError, ValueError):
        takes_two = False
    row = rows[i - 1]
    return fn(row, i) if takes_two else fn(row)


def _row_details(row_details: object, rows: list[dict[str, Any]]) -> Optional[list[Any]]:
    """Each row's details (None for none), or None without `row_details`."""
    if row_details is None:
        return None
    n = len(rows)
    if callable(row_details):
        details = [_call_row_details(row_details, rows, i) for i in range(1, n + 1)]
    elif isinstance(row_details, Sequence) and not isinstance(row_details, (str, bytes)) or hasattr(row_details, "tolist"):
        details = list(row_details.tolist() if hasattr(row_details, "tolist") else row_details)  # type: ignore[union-attr]
        if len(details) != n:
            raise ValueError(f"`row_details` must have one element per row of `data` ({n}), not {len(details)}.")
    else:
        raise TypeError("`row_details` must be a function of a row, or a list with one element per row.")
    return [None if _empty_details(d) else d for d in details]


def _details_placeholder() -> Tag:
    # Shown until a lazy row's details arrive. No text, so the table's search
    # doesn't match it.
    return tags.div(
        tags.span(class_="cds--skeleton__text"),
        tags.span(class_="cds--skeleton__text"),
        class_="carbonite-details-loading",
        role="status",
        aria_label="Loading details",
    )


def _details_error() -> Tag:
    return tags.div("Details couldn't be loaded.", class_="carbonite-details-error")


# Lazy details: a new token for each lazy table, so replies meant for an
# earlier render are ignored
_tokens = itertools.count(1)


@dataclass
class _LazyDetails:
    token: str
    fn: Callable[..., Any]
    rows: list[dict[str, Any]]
    id: Optional[str]


# ---------------------------------------------------------------- toolbar


@dataclass
class CarbonTableToolbar:
    """A table's toolbar, made by :func:`carbon_table_toolbar`."""

    content: tuple[TagChild, ...] = field(default_factory=tuple)
    search: bool = True
    search_placeholder: str = "Filter table"
    batch_actions: Optional[Sequence[TagChild]] = None


def carbon_table_toolbar(
    *args: TagChild,
    search: bool = True,
    search_placeholder: str = "Filter table",
    batch_actions: Optional[Sequence[TagChild] | TagChild] = None,
) -> CarbonTableToolbar:
    """The toolbar above a :func:`carbon_table`: a search box, controls on the
    right (``*args``, e.g. buttons), and batch actions (typically
    :func:`carbon_button`s) shown in its place while rows are selected (needs
    ``selection="multiple"``)."""
    check_bool(search, "search")
    if batch_actions is not None and not isinstance(batch_actions, (list, tuple)):
        batch_actions = [batch_actions]
    return CarbonTableToolbar(args, search, search_placeholder, batch_actions)


def _toolbar_tag(toolbar: CarbonTableToolbar, size: str) -> Tag:
    # Carbon's toolbar only has xs, sm and lg sizes
    toolbar_size = size if size in ("xs", "sm") else "lg"
    return Tag(
        "cds-table-toolbar",
        {"slot": "toolbar", "size": toolbar_size},
        Tag("cds-table-batch-actions", *toolbar.batch_actions) if toolbar.batch_actions else None,
        Tag(
            "cds-table-toolbar-content",
            {"size": toolbar_size},
            Tag("cds-table-toolbar-search", {"persistent": True, "placeholder": toolbar.search_placeholder, "size": toolbar_size}) if toolbar.search else None,
            *toolbar.content,
        ),
    )


# ------------------------------------------------------------------ table


def _check_page_sizes(page_size: Optional[int], page_sizes: Sequence[int]) -> list[int]:
    def is_count(x: object) -> bool:
        return isinstance(x, int) and not isinstance(x, bool) and x >= 1

    if page_size is not None and not is_count(page_size):
        raise ValueError("`page_size` must be a single whole number of at least 1, or None.")
    if not page_sizes or not all(is_count(n) for n in page_sizes):
        raise ValueError("`page_sizes` must be whole numbers of at least 1.")
    return sorted(set(page_sizes) | ({page_size} if page_size is not None else set()))


def _check_selected(selected: object, keys: list[str], selection: str) -> list[str]:
    if selected is None:
        return []
    chosen = [str(selected)] if isinstance(selected, (str, int)) else [str(s) for s in selected]  # type: ignore[union-attr]
    if not chosen:
        return []
    if selection == "none":
        raise ValueError('`selected` needs `selection` to be "multiple" or "single".')
    unknown = [s for s in chosen if s not in keys]
    if unknown:
        raise ValueError(f"`selected` must match rows of `data`: unknown {', '.join(unknown)}. Use `row_key` values, or row numbers (from 1) without a `row_key`.")
    if selection == "single" and len(chosen) > 1:
        raise ValueError('With selection="single", `selected` must be a single row.')
    return chosen


def _cell(value: object, column: CarbonTableColumn, name: str) -> TagChild:
    content = column.formatter(value) if column.formatter is not None else value
    content = cell_text(content)
    if column.action and column.action_icon is not None:
        # Plain text, then an icon-only button
        text = content if isinstance(content, str) and content != "" else None
        return tags.span(
            tags.span(content),
            tags.button(
                carbon_icon(column.action_icon, size=16),
                type="button",
                class_="carbonite-cell-action carbonite-cell-action--icon",
                data_column=name,
                title=column.action_label,
                aria_label=column.action_label if text is None else f"{column.action_label}: {text}",
            ),
            class_="carbonite-cell-with-action",
        )
    if column.action:
        # A button that srcjs/table-cell-action.js reports as
        # input.<id>_cell_click(). Same text, so search and sorting are
        # unaffected.
        return tags.button(content, type="button", class_="carbonite-cell-action", data_column=name)
    return content


def carbon_table(
    data: object,
    columns: Optional[Mapping[str, TagChild | CarbonTableColumn]] = None,
    size: Literal["md", "xs", "sm", "lg", "xl"] = "md",
    sortable: bool = False,
    selection: Literal["none", "multiple", "single"] = "none",
    selected: object = None,
    row_key: Optional[str] = None,
    title: Optional[TagChild] = None,
    description: Optional[TagChild] = None,
    toolbar: Optional[CarbonTableToolbar] = None,
    page_size: Optional[int] = None,
    page_sizes: Sequence[int] = (10, 25, 50, 100),
    row_details: object = None,
    expand_all: bool = False,
    lazy_details: bool = False,
    id: Optional[str] = None,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon data table. Use it in the UI, or return it from
    :func:`render_carbon_table`. Sorting, search and paging happen in the
    browser, so every row is sent to it: it suits tables of up to a few
    thousand rows.

    Parameters
    ----------
    data
        A pandas or polars data frame, a list of dicts (rows), or a dict of
        columns. Every column is shown, in order.
    columns
        Columns' headings or :func:`carbon_table_column` settings, as
        {column: heading or settings}.
    size
        The row height.
    sortable
        Whether columns can be sorted (each column's ``sortable`` overrides
        it). Numbers, dates and logicals sort by value; other columns by
        their text; missing values last.
    selection
        ``"none"``, ``"multiple"`` (checkboxes) or ``"single"`` (radio
        buttons). The selected rows are ``input.<id>_selected()``, where
        ``<id>`` is the table's ``id``, or inside :func:`render_carbon_table`
        the output's: their ``row_key`` values (strings), or row numbers
        (from 1, as in R) without one; None when none is selected.
        :func:`update_carbon_table_selection` changes it.
    selected
        Rows selected at first: ``row_key`` values, or row numbers.
    row_key
        A column whose values identify the rows (unique, not missing).
    title, description
        A title and description above the table.
    toolbar
        A :func:`carbon_table_toolbar`.
    page_size
        Rows per page, with Carbon's pagination bar; None shows every row.
        The current size is ``input.<id>_page_size()``.
    page_sizes
        The sizes the pagination bar offers.
    row_details
        Content each row expands to: a function of a row (a dict; given a
        second argument, also the row number), or a list with one element
        per row. Rows whose details are None, NaN or "" can't expand.
    expand_all
        Whether the header has a button to expand every row.
    lazy_details
        Whether to call the ``row_details`` function only when a row is first
        expanded (needs :func:`render_carbon_table`).
    id
        The table's id (namespaced in a module). Inside
        :func:`render_carbon_table`, the output's id by default.
    """
    check_choice(size, "size", TABLE_SIZES)
    check_choice(selection, "selection", ("none", "multiple", "single"))
    check_bool(sortable, "sortable")
    check_bool(expand_all, "expand_all")
    check_bool(lazy_details, "lazy_details")
    selectable = selection != "none"
    sizes = _check_page_sizes(page_size, page_sizes)
    if lazy_details and not callable(row_details):
        raise ValueError("`lazy_details` needs `row_details` to be a function of a row.")

    names, rows = table_data(data)
    keys = row_keys(rows, row_key)
    # Namespaced in a module, like the other inputs' ids (R leaves it as
    # given, so R apps use ns() themselves)
    id = resolve_id(id) if id is not None else None

    # Lazy: a placeholder for every row now; render_carbon_table() calls
    # `row_details` for a row when it's expanded
    lazy = _LazyDetails(f"lazy-{next(_tokens)}", row_details, rows, id) if lazy_details else None  # type: ignore[arg-type]
    details = [_details_placeholder() for _ in rows] if lazy_details else _row_details(row_details, rows)
    if expand_all and details is None:
        raise ValueError("`expand_all` needs `row_details`.")

    columns_ = _normalize_columns(names, columns, sortable)
    chosen = _check_selected(selected, keys, selection)
    if toolbar is not None and not isinstance(toolbar, CarbonTableToolbar):
        raise TypeError("`toolbar` must be created with carbon_table_toolbar().")
    if toolbar is not None and toolbar.batch_actions and selection != "multiple":
        raise ValueError('Batch actions need selection="multiple" in carbon_table().')

    sort_values = {name: _sort_values([row.get(name) for row in rows]) for name in names}

    header = Tag(
        "cds-table-head",
        Tag(
            "cds-table-header-row",
            {"size": size},
            *[
                Tag(
                    "cds-table-header-cell",
                    {"is-sortable": "none" if column.sortable else None, "data-sort-type": "numeric" if sort_values[name] is not None else None},
                    column.label,
                )
                for name, column in columns_.items()
            ],
        ),
    )

    # `data-row-index` lets srcjs/table-sort.js restore the original order;
    # `data-row-key` is what the selection binding reports; a
    # `selection-name` makes Carbon draw the row's checkbox/radio;
    # `data-page-hidden` hides rows after the first page. With details, each
    # row is followed by its `cds-table-expanded-row` (empty, `data-empty`,
    # for a row without: Carbon's search reads each row's next sibling).
    body_rows: list[Tag] = []
    for i, (row, key) in enumerate(zip(rows, keys), start=1):
        page_hidden = page_size is not None and i > page_size
        body_rows.append(
            Tag(
                "cds-table-row",
                {
                    "size": size,
                    "data-row-index": i,
                    "data-row-key": key,
                    "selection-name": key if selectable else None,
                    "selected": selectable and key in chosen,
                    "data-page-hidden": page_hidden,
                },
                *[
                    Tag(
                        "cds-table-cell",
                        {"data-sort-value": sort_values[name][i - 1] if sort_values[name] is not None else None},
                        _cell(row.get(name), column, name),
                    )
                    for name, column in columns_.items()
                ],
            )
        )
        if details is not None:
            content = details[i - 1]
            body_rows.append(
                Tag(
                    "cds-table-expanded-row",
                    {
                        "data-expands-row": i,
                        "data-empty": content is None,
                        # A placeholder until srcjs/table-lazy-details.js
                        # loads the content
                        "data-lazy": lazy_details,
                        "data-page-hidden": page_hidden,
                    },
                    content,
                )
            )

    table = build_carbon_tag(
        "cds-table",
        Tag("cds-table-header-title", {"slot": "title"}, title) if title is not None else None,
        Tag("cds-table-header-description", {"slot": "description"}, description) if description is not None else None,
        _toolbar_tag(toolbar, size) if toolbar is not None else None,
        header,
        Tag("cds-table-body", *body_rows),
        attrs={
            "id": id,
            "size": size,
            "is-selectable": selectable,
            "radio": selection == "single",
            "class": "carbonite-selectable-table" if selectable else None,
            "expandable": details is not None,
            "batch-expansion": expand_all,
            # srcjs/table-lazy-details.js sends this back with each request,
            # so replies meant for an earlier render are ignored
            "data-lazy-details": lazy.token if lazy is not None else None,
            "data-row-key-type": ("index" if row_key is None else "key") if selectable else None,
            **kwargs,
        },
    )

    if page_size is not None:
        # srcjs/table-pagination.js finds the table and its pagination
        # through this wrapper
        pagination_size = "sm" if size in ("xs", "sm") else "md" if size == "md" else "lg"
        table = tags.div(
            table,
            Tag(
                "cds-pagination",
                {"page": 1, "page-size": page_size, "total-items": len(rows), "size": pagination_size},
                *[Tag("cds-select-item", {"value": n}, str(n)) for n in sizes],
            ),
            class_="carbonite-paginated-table",
        )

    # Picked up by render_carbon_table()
    table._carbonite_lazy = lazy  # type: ignore[attr-defined]
    return table


def update_carbon_table_selection(id: str, selected: object = None, session: Optional[Session] = None) -> None:
    """Change a :func:`carbon_table`'s selection from the server: the rows'
    ``row_key`` values or row numbers, or None to clear it. ``id`` is the
    table's id, or inside :func:`render_carbon_table` the output's."""
    chosen = [] if selected is None else [str(selected)] if isinstance(selected, (str, int)) else [str(s) for s in selected]  # type: ignore[union-attr]
    require_active_session(session).send_input_message(f"{id}_selected", {"selected": chosen})


# ----------------------------------------------------- output and render


def carbon_table_output(
    id: str,
    initial_columns: Optional[Sequence[str]] = None,
    initial_rows: int = 5,
    size: Literal["md", "xs", "sm", "lg", "xl"] = "md",
    **kwargs: TagAttrValue,
) -> Tag:
    """The place for a :func:`render_carbon_table` output. It shows a loading
    skeleton until the table renders, and again while it re-renders.

    Parameters
    ----------
    initial_columns
        Headings for the skeleton, e.g. the table's; blank by default.
    initial_rows
        How many skeleton rows to show.
    size
        The skeleton's row height: the table's ``size``.
    """
    check_choice(size, "size", TABLE_SIZES)
    if isinstance(initial_rows, bool) or not isinstance(initial_rows, (int, float)) or initial_rows < 0:
        raise ValueError("`initial_rows` must be a single non-negative number.")
    labels = [""] * 5 if initial_columns is None else [str(label) for label in initial_columns]

    def skeleton_text() -> Tag:
        return tags.span(class_="cds--skeleton__text")

    # A regular cds-table whose cells hold skeleton text, so it takes its row
    # heights from `size` like the real table
    skeleton = build_carbon_tag(
        "cds-table",
        Tag(
            "cds-table-head",
            Tag("cds-table-header-row", {"size": size}, *[Tag("cds-table-header-cell", label if label else skeleton_text()) for label in labels]),
        ),
        Tag(
            "cds-table-body",
            *[Tag("cds-table-row", {"size": size}, *[Tag("cds-table-cell", skeleton_text()) for _ in labels]) for _ in range(int(initial_rows))],
        ),
        attrs={"class": "carbon-table-output__skeleton", "size": size, "aria-hidden": "true"},
    )
    # Starts in the loading state; srcjs/carbon-table.js toggles it as the
    # output recalculates and renders
    return tags.div(
        kwargs,
        ui.output_ui(id, class_="carbon-table-output__table"),
        skeleton,
        class_="carbon-table-output carbon-table-output--loading",
    )


# The lazy tables of each session (by its root), by their input base
_registries: "weakref.WeakKeyDictionary[Session, dict[str, _LazyDetails]]" = weakref.WeakKeyDictionary()


def _register_lazy_details(table: object, output_id: str, session: Session) -> None:
    lazy = getattr(table, "_carbonite_lazy", None)
    if lazy is None:
        return

    # Like the selection input, named after the table's id (already
    # namespaced) or else the output's. Requests and replies use full ids, so
    # work at the root session, with ids it takes as they are (a module's
    # contain "-", which it would reject).
    base = ResolvedId(lazy.id if lazy.id is not None else session.ns(output_id))
    root = session.root_scope()
    registry = _registries.setdefault(root, {})
    first_render = base not in registry
    registry[base] = lazy
    if not first_render:
        return

    # One observer per table, for the session; it always uses the latest
    # render
    # (input[name] exists, unset, until the browser sends a request)
    request = root.input[ResolvedId(f"{base}_details_request")]
    with session_context(root):

        @reactive.effect
        @reactive.event(request)
        async def _send_details():
            await _send_lazy_details(root, base, registry.get(base), request())


async def _send_lazy_details(session: Session, base: str, lazy: Optional[_LazyDetails], request: Any) -> None:
    """Build the requested rows' details and send them to the browser."""
    if lazy is None or not isinstance(request, Mapping) or request.get("token") != lazy.token:
        return

    rows = []
    for row in request.get("rows") or []:
        try:
            i = int(row)
        except (TypeError, ValueError):
            continue
        if 1 <= i <= len(lazy.rows) and i not in rows:
            rows.append(i)

    details = []
    for i in rows:
        try:
            # Isolated: reading reactives here shouldn't make the effect
            # depend on them
            with reactive.isolate():
                content = _call_row_details(lazy.fn, lazy.rows, i)
        except Exception as error:  # noqa: BLE001 - shown as the row's error
            import warnings

            warnings.warn(f"`row_details` failed for row {i} of table {base!r}: {error}", stacklevel=1)
            content = _details_error()
        if _empty_details(content):
            details.append({"row": i, "empty": True})
            continue
        # As insert_ui() renders UI (Python Shiny has no public equivalent)
        rendered = session._process_ui(content)
        details.append({"row": i, "empty": False, "html": rendered["html"], "deps": rendered["deps"]})

    await session.send_custom_message("carbonite-table-details", {"table": base, "token": lazy.token, "details": details})


class render_carbon_table(render.ui):
    """Render a :func:`carbon_table` into a :func:`carbon_table_output`: a
    decorator, like :class:`shiny.render.ui`, for a function returning the
    table. With ``lazy_details=True``, it answers the browser's requests for
    row details as rows are expanded."""

    def auto_output_ui(self, **kwargs: Any) -> Tag:  # type: ignore[override]
        return carbon_table_output(self.output_id, **kwargs)

    async def transform(self, value: TagChild) -> Any:
        session = get_current_session()
        if session is not None:
            _register_lazy_details(value, self.output_id, session)
        return await super().transform(value)
