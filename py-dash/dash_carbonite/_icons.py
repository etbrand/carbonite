"""Carbon's icons, from icons.json.gz (built from @carbon/icons by scripts/icons.mjs)."""

from __future__ import annotations

import difflib
import gzip
import json
import re
from functools import cache
from pathlib import Path
from typing import Any, TypedDict

SIZES = (16, 20, 24, 32)


class IconArtwork(TypedDict):
    """An icon's artwork, for a component's `icon` prop."""

    view_box: str
    svg: str
    size: int


@cache
def _data() -> dict[str, Any]:
    path = Path(__file__).with_name("icons.json.gz")
    with gzip.open(path, "rt", encoding="utf-8") as file:
        return json.load(file)


def icon(name: str, size: int = 16) -> IconArtwork:
    """A Carbon icon, for a component's `icon` prop.

    Args:
        name: The icon's name, like "home" or "chart--bar". Search them with
            `icon_names()`, or at https://carbondesignsystem.com/elements/icons/library/.
        size: 16, 20, 24 or 32 (pixels). Carbon draws some icons differently
            at small sizes.

    Returns:
        The icon's artwork at that size.

    Example:
        ```python
        dc.NavItem("Reports", href="/reports", icon=dc.icon("report"))
        ```
    """
    if size not in SIZES:
        raise ValueError(f"size must be one of {', '.join(map(str, SIZES))}, not {size!r}.")

    icons = _data()["icons"]
    if not isinstance(name, str) or name not in icons:
        raise ValueError(_unknown_icon_message(name))

    artwork = next(a for a in icons[name]["artworks"] if size in a["sizes"])
    return {"view_box": artwork["view_box"], "svg": artwork["svg"], "size": size}


def icon_names(pattern: str | None = None) -> list[str]:
    """The names of Carbon's icons.

    Args:
        pattern: A regular expression, matched case-insensitively against
            each icon's name, friendly name and aliases. Without one, every
            icon's name.

    Returns:
        The matching icons' names.

    Example:
        ```python
        dc.icon_names("chart")
        ```
    """
    icons = _data()["icons"]
    if pattern is None:
        return list(icons)

    regex = re.compile(pattern, re.IGNORECASE)
    return [
        name
        for name, entry in icons.items()
        if regex.search("|".join([name, entry["friendly_name"], *entry["aliases"]]))
    ]


def _unknown_icon_message(name: object) -> str:
    if not isinstance(name, str) or not name:
        return f'An icon name must be a non-empty string, like "add", not {name!r}.'

    # Suggest, in order (as the R package does): the name in another case,
    # names with it as a whole word ("trash" -> trash-can), icons with it as
    # an alias ("bin" -> trash-can), names containing it, then near misses
    # ("chevron-down" -> chevron--down).
    icons = _data()["icons"]
    needle = name.lower()
    names = list(icons)
    word = re.compile(rf"(^|-){re.escape(needle)}(-|$)")

    candidates = [
        *(n for n in names if n.lower() == needle),
        *sorted((n for n in names if word.search(n)), key=len),
        *(n for n in names if needle in (a.lower() for a in icons[n]["aliases"])),
        *sorted((n for n in names if needle in n), key=len),
        *difflib.get_close_matches(needle, names, n=5, cutoff=0.8),
    ]
    suggestions = list(dict.fromkeys(candidates))[:5]

    message = f'Unknown Carbon icon "{name}".'
    if suggestions:
        message += " Did you mean " + ", ".join(f'"{s}"' for s in suggestions) + "?"
    return message + f' Search the icons with dash_carbonite.icon_names("{name}").'
