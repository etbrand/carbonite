"""Building Carbon tags, as the R package's utils.R does."""

from __future__ import annotations

import re
from typing import Any

from htmltools import Tag, TagChild

from ._dependencies import carbon_dependency


def build_carbon_tag(name: str, *children: TagChild, attrs: dict[str, Any] | None = None) -> Tag:
    """A tag for a Carbon element, with the Carbon bundle attached.

    Every component attaches the bundle itself, so it works outside
    `carbon_page()`; htmltools de-duplicates dependencies by name.
    `attrs` holds attributes by their HTML names (with dashes); None and
    False leave an attribute out, True writes it without a value.
    """
    return Tag(name, attrs or {}, *children, carbon_dependency())


def check_choice(value: object, arg: str, choices: tuple[str, ...]) -> str:
    """`value` if it's one of `choices`, else a clear error (R's match.arg())."""
    if value not in choices:
        options = ", ".join(f'"{choice}"' for choice in choices)
        raise ValueError(f"`{arg}` must be one of {options}, not {value!r}.")
    return value  # type: ignore[return-value]


def check_bool(value: object, arg: str) -> bool:
    if not isinstance(value, bool):
        raise TypeError(f"`{arg}` must be True or False, not {value!r}.")
    return value


def drop_none(message: dict[str, Any]) -> dict[str, Any]:
    """An update message without the values not given."""
    return {key: value for key, value in message.items() if value is not None}


_ARIA_LABEL = re.compile(r"aria[-_]label(ledby)?_?", re.IGNORECASE)


def hide_label_attr(hide_label: object, label: object, kwargs: dict[str, Any]) -> bool:
    """The ``hide-label`` attribute for ``hide_label``: Carbon's own, which
    keeps the label as the input's accessible name but hides it visually.

    Hiding needs a label to keep. An ``aria-label`` (or ``aria-labelledby``)
    among the attributes would sit on the Carbon element, while the control
    it should name is in the element's shadow DOM, so it never reaches it:
    point to ``label`` and ``hide_label`` instead.
    """
    check_bool(hide_label, "hide_label")
    aria = [name for name in kwargs if _ARIA_LABEL.fullmatch(name)]
    if aria:
        raise ValueError(
            f"`{aria[0]}` doesn't name this input: Carbon keeps the input in its shadow DOM, "
            "out of the attribute's reach. Give it a `label`, with `hide_label=True` to hide "
            "the label but keep it for screen readers."
        )
    empty = label is None or (isinstance(label, str) and not label.strip())
    if hide_label and empty:
        raise ValueError("`hide_label=True` needs a `label`: the hidden label is what names the input for screen readers.")
    return bool(hide_label)
