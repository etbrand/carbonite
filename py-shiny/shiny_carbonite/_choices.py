"""The choice inputs' items and value encoding, as the R package's utils.R
builds them (and srcjs/controllers/options.js reads them): each item's value
is its 0-based index, and the element carries the choices' values as JSON in
`data-values`, so values can contain commas. Values are strings, as in R.

`choices` follow Shiny for Python's convention: a list of values (each its own
label), or a dict of {value: label}; for a select, a dict whose value is a
dict is a group, {heading: {value: label}}.
"""

from __future__ import annotations

import json
import re
from typing import Any, Callable, Mapping, Sequence, Union

from htmltools import Tag, TagChild

Choices = Union[Sequence[Any], Mapping[Any, Any]]


def sub_id(id: str, value: object) -> str:
    """An element id for one choice of an input (R's .sub_id())."""
    return f"{id}__{re.sub(r'[^A-Za-z0-9_-]', '_', str(value))}"


def normalize_choices(choices: Choices) -> list[tuple[str, TagChild]]:
    """[(value, label), ...] for flat choices."""
    if isinstance(choices, Mapping):
        return [(str(value), label) for value, label in choices.items()]
    if isinstance(choices, (str, bytes)) or not isinstance(choices, Sequence):
        raise TypeError("`choices` must be a list of values, or a dict of {value: label}.")
    return [(str(value), str(value)) for value in choices]


def values_json(values: Sequence[str]) -> str:
    """The `data-values` attribute: the values as a JSON array of strings,
    written as R's jsonlite writes it."""
    return json.dumps([str(value) for value in values], separators=(",", ":"), ensure_ascii=False)


def as_strings(selected: object) -> list[str]:
    if selected is None:
        return []
    if isinstance(selected, (str, int, float)):
        return [str(selected)]
    return [str(value) for value in selected]  # type: ignore[union-attr]


def value_indices(values: Sequence[str], selected: object) -> list[str]:
    """0-based indices (as strings) of `selected` among `values`."""
    wanted = as_strings(selected)
    return [str(values.index(value)) for value in wanted if value in values]


def choice_items(
    choices: Choices | list[tuple[str, TagChild]],
    tag_name: str,
    selected: object = None,
    label: str | None = None,
    attrs: Callable[[str], dict[str, Any]] = lambda value: {},
    start: int = 0,
) -> tuple[list[Tag], list[str]]:
    """One `tag_name` element per choice, valued by index. `label` is how the
    item shows its text: as content (None) or an attribute (e.g.
    "label-text"). Returns (items, values)."""
    pairs = choices if _is_pairs(choices) else normalize_choices(choices)  # type: ignore[arg-type]
    chosen = as_strings(selected)
    items = []
    for index, (value, text) in enumerate(pairs, start=start):
        item_attrs: dict[str, Any] = {"value": str(index), **attrs(value), "selected": value in chosen}
        if label is None:
            items.append(Tag(tag_name, item_attrs, text))
        else:
            item_attrs[label] = text
            items.append(Tag(tag_name, item_attrs))
    return items, [value for value, _ in pairs]


def _is_pairs(choices: object) -> bool:
    return isinstance(choices, list) and all(isinstance(item, tuple) and len(item) == 2 for item in choices) and bool(choices)


def choices_message(choices: Choices) -> list[dict[str, Any]]:
    """`choices` for an update message: an ordered list of {label, value}; for
    a select, a group is {label, options}. The JS normalises them with
    normalizeOptions()."""
    if isinstance(choices, Mapping):
        out = []
        for key, item in choices.items():
            if isinstance(item, Mapping):
                out.append({"label": str(key), "options": [{"label": label, "value": value} for value, label in normalize_choices(item)]})
            else:
                out.append({"label": item, "value": str(key)})
        return out
    return [{"label": label, "value": value} for value, label in normalize_choices(choices)]
