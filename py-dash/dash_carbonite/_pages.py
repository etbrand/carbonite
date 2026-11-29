"""Side navigation from Dash Pages."""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from typing import Any

import dash

from ._icons import icon as _icon
from .NavItem import NavItem


def page_nav_items(pages: Iterable[Mapping[str, Any]] | None = None) -> list[NavItem]:
    """A `NavItem` for each Dash page, for `SideNav`.

    Args:
        pages: Entries of `dash.page_registry`, to show only some pages or in
            another order. Defaults to every registered page, in the
            registry's order (set with `dash.register_page(order=)`).

    Returns:
        A list of `NavItem`s, labelled with each page's `name` and linking to
        its `relative_path`. A page registered with an `icon`, e.g.
        `dash.register_page(__name__, icon="report")`, gets that Carbon
        icon (an icon name, or the result of `dash_carbonite.icon()`).

    Example:
        ```python
        app = Dash(__name__, use_pages=True)
        app.layout = dc.Page(
            dash.page_container,
            sidebar=dc.SideNav(dc.page_nav_items()),
        )
        ```
    """
    if pages is None:
        pages = dash.page_registry.values()

    items = []
    for page in pages:
        icon = page.get("icon")
        if isinstance(icon, str):
            icon = _icon(icon)

        kwargs = {"icon": icon} if icon is not None else {}
        items.append(NavItem(page["name"], href=page["relative_path"], **kwargs))

    return items
