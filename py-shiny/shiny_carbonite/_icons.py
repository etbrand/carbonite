"""Carbon's icons, from icons.json.gz (built from @carbon/icons by
srcjs/scripts/icons.mjs: the same data as the R and Dash packages')."""

from __future__ import annotations

import difflib
import gzip
import json
import re
from functools import cache
from pathlib import Path
from typing import Any

from htmltools import HTML, Tag, TagAttrValue, tags

SIZES = (16, 20, 24, 32)


@cache
def _data() -> dict[str, Any]:
    path = Path(__file__).with_name("icons.json.gz")
    with gzip.open(path, "rt", encoding="utf-8") as file:
        return json.load(file)


def carbon_icon(name: str, size: int = 16, title: str | None = None, **kwargs: TagAttrValue) -> Tag:
    """A Carbon icon, as inline SVG.

    Parameters
    ----------
    name
        The icon's name, like ``"home"`` or ``"chart--bar"``. Search them with
        :func:`carbon_icon_names`, or at
        https://carbondesignsystem.com/elements/icons/library/.
    size
        16, 20, 24 or 32 (pixels). Carbon draws some icons differently at
        small sizes.
    title
        A title, making the icon an image screen readers announce. Without
        one, it's decorative (hidden from them).
    **kwargs
        More attributes for the ``<svg>``.

    Returns
    -------
    :
        The ``<svg>`` tag.
    """
    check_icon_name(name)
    if size not in SIZES:
        raise ValueError(f"`size` must be one of {', '.join(map(str, SIZES))}, not {size!r}.")
    if title is not None and not isinstance(title, str):
        raise TypeError(f"`title` must be a string or None, not {title!r}.")

    artwork = next(a for a in _data()["icons"][name]["artworks"] if size in a["sizes"])
    return Tag(
        "svg",
        {
            "xmlns": "http://www.w3.org/2000/svg",
            "viewBox": artwork["view_box"],
            "width": size,
            "height": size,
            "fill": "currentColor",
            "focusable": "false",
            "preserveAspectRatio": "xMidYMid meet",
            "class": "carbon-icon",
            "aria-hidden": "true" if title is None else None,
            "role": "img" if title is not None else None,
        },
        kwargs,
        tags.title(title) if title is not None else None,
        HTML(artwork["svg"]),
    )


def carbon_icon_names(pattern: str | None = None) -> list[str]:
    """The names of Carbon's icons.

    Parameters
    ----------
    pattern
        A regular expression, matched case-insensitively against each icon's
        name, friendly name and aliases. Without one, every icon's name.
    """
    icons = _data()["icons"]
    if pattern is None:
        return list(icons)

    regex = re.compile(pattern, re.IGNORECASE)
    return [name for name, entry in icons.items() if regex.search("|".join([name, entry["friendly_name"], *entry["aliases"]]))]


def check_icon_name(name: object, arg: str = "name") -> str:
    if not isinstance(name, str) or not name:
        raise ValueError(f'`{arg}` must be a single icon name, like "add", not {name!r}.')
    if name in _data()["icons"]:
        return name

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

    message = f'Unknown Carbon icon "{name}" for `{arg}`.'
    if suggestions:
        message += " Did you mean " + ", ".join(f'"{s}"' for s in suggestions) + "?"
    raise ValueError(message + f' Search the icons with carbon_icon_names("{name}").')


def slot_icon(icon: str | Tag, slot: str | None = "icon", size: int = 16, arg: str = "icon") -> Tag:
    """An icon for a component's slot, from a name or a :func:`carbon_icon`."""
    if isinstance(icon, str):
        check_icon_name(icon, arg=arg)
        return carbon_icon(icon, size=size, slot=slot)
    if isinstance(icon, Tag) and icon.name == "svg":
        copy = Tag(icon.name, dict(icon.attrs), *icon.children)
        if slot is not None:
            copy.attrs["slot"] = slot
        return copy
    raise TypeError(f"`{arg}` must be an icon name or a carbon_icon(), not {icon!r}.")
