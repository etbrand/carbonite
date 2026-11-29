"""Building Carbon tags, as the R package's utils.R does."""

from __future__ import annotations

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
