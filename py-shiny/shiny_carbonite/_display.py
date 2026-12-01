"""Display components that can be inputs: tabs, tags, tiles and the
accordion. Their Shiny bindings are the R package's (srcjs/bindings/), so the
markup and update messages are the same."""

from __future__ import annotations

import warnings
from dataclasses import dataclass, field
from typing import Any, Literal, Optional

from htmltools import Tag, TagAttrValue, TagChild, TagList, tags
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._icons import slot_icon
from ._utils import build_carbon_tag, check_bool, check_choice

TAG_TYPES = ("gray", "cool-gray", "warm-gray", "red", "magenta", "purple", "blue", "cyan", "teal", "green", "high-contrast", "outline")
TagType = Literal["gray", "cool-gray", "warm-gray", "red", "magenta", "purple", "blue", "cyan", "teal", "green", "high-contrast", "outline"]
TAG_SIZES = ("md", "sm", "lg")


def _id(id: Optional[str]) -> Optional[str]:
    return resolve_id(id) if id is not None else None


# ------------------------------------------------------------------- tabs


@dataclass
class CarbonTab:
    """One tab of :func:`carbon_tabs`, made by :func:`carbon_tab`."""

    value: str
    label: TagChild
    content: tuple[TagChild, ...] = field(default_factory=tuple)
    disabled: bool = False


def carbon_tab(value: str, label: TagChild, *args: TagChild, disabled: bool = False) -> CarbonTab:
    """A tab for :func:`carbon_tabs`: its value (the input's value while it's
    selected), its label, and its panel's content."""
    return CarbonTab(value, label, args, check_bool(disabled, "disabled"))


def carbon_tabs(id: str, *args: CarbonTab, selected: Optional[str] = None) -> TagList:
    """Carbon tabs, each showing its panel. Its input is the selected tab's
    value; :func:`update_carbon_tabs` selects one from the server.

    Parameters
    ----------
    id
        The input's id.
    *args
        :func:`carbon_tab`s.
    selected
        The selected tab's value. Defaults to the first enabled tab.
    """
    if not args:
        raise ValueError("carbon_tabs() requires at least one carbon_tab().")
    if not all(isinstance(tab, CarbonTab) for tab in args):
        raise TypeError("All the tabs must be created with carbon_tab().")
    values = [tab.value for tab in args]
    if len(set(values)) != len(values):
        raise ValueError("Tab values must be unique.")
    if selected is None:
        enabled = [tab.value for tab in args if not tab.disabled]
        if not enabled:
            raise ValueError("At least one tab must be enabled.")
        selected = enabled[0]
    if selected not in values:
        raise ValueError("`selected` must match a tab value.")

    resolved = resolve_id(id)
    tab_list = [
        Tag(
            "cds-tab",
            {
                "id": f"{resolved}-tab-{i}",
                "value": tab.value,
                "target": f"{resolved}-panel-{i}",
                "disabled": tab.disabled,
                "selected": tab.value == selected,
            },
            tab.label,
        )
        for i, tab in enumerate(args, start=1)
    ]
    panels = [Tag("cds-tab-panel", {"id": f"{resolved}-panel-{i}", "value": tab.value}, *tab.content) for i, tab in enumerate(args, start=1)]
    return TagList(build_carbon_tag("cds-tabs", *tab_list, attrs={"id": resolved, "value": selected}), *panels)


def update_carbon_tabs(id: str, selected: str, session: Optional[Session] = None) -> None:
    """Select a tab of :func:`carbon_tabs` from the server."""
    if not isinstance(selected, str):
        raise TypeError("`selected` must be a single tab value.")
    require_active_session(session).send_input_message(id, {"value": selected})


# ------------------------------------------------------------------- tags


def _tag_attrs(size: str, disabled: bool, icon: str | Tag | None) -> tuple[dict[str, Any], Optional[Tag]]:
    """The attributes all tag variants share, and the icon. Carbon only shows
    the icon at md and lg sizes."""
    check_bool(disabled, "disabled")
    if icon is not None and size == "sm":
        warnings.warn('Carbon doesn\'t show icons on "sm" tags; use size="md" or "lg".', stacklevel=3)
    return {"size": size, "disabled": disabled}, slot_icon(icon, slot="icon") if icon is not None else None


def _text(label: object) -> str:
    # Interactive variants take their text as the `text` attribute
    if not isinstance(label, str):
        raise TypeError("`label` must be a single string.")
    return label


def carbon_tag(
    label: TagChild,
    type: TagType = "gray",
    size: Literal["md", "sm", "lg"] = "md",
    icon: str | Tag | None = None,
    disabled: bool = False,
    id: Optional[str] = None,
    dismissible: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon tag: a small label, e.g. a status or a category. With
    ``dismissible=True``, a :func:`carbon_dismissible_tag` (needs ``id``)."""
    check_choice(type, "type", TAG_TYPES)
    check_choice(size, "size", TAG_SIZES)
    if dismissible:
        return carbon_dismissible_tag(id, label, type=type, size=size, icon=icon, disabled=disabled, **kwargs)  # type: ignore[arg-type]
    shared, icon_tag = _tag_attrs(size, disabled, icon)
    return build_carbon_tag("cds-tag", icon_tag, label, attrs={"id": _id(id), "type": type, **shared, **kwargs})


def carbon_dismissible_tag(
    id: str,
    label: str,
    type: TagType = "gray",
    size: Literal["md", "sm", "lg"] = "md",
    icon: str | Tag | None = None,
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon tag with a close button. Its input is True once the user has
    closed it."""
    check_choice(type, "type", TAG_TYPES)
    check_choice(size, "size", TAG_SIZES)
    shared, icon_tag = _tag_attrs(size, disabled, icon)
    return build_carbon_tag("cds-dismissible-tag", icon_tag, attrs={"id": resolve_id(id), "type": type, "text": _text(label), **shared, **kwargs})


def carbon_selectable_tag(
    id: str,
    label: str,
    selected: bool = False,
    size: Literal["md", "sm", "lg"] = "md",
    icon: str | Tag | None = None,
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon tag the user can select and deselect, e.g. a filter. Its
    input is True while it's selected."""
    check_choice(size, "size", TAG_SIZES)
    check_bool(selected, "selected")
    shared, icon_tag = _tag_attrs(size, disabled, icon)
    return build_carbon_tag("cds-selectable-tag", icon_tag, attrs={"id": resolve_id(id), "text": _text(label), "selected": selected, **shared, **kwargs})


def carbon_operational_tag(
    id: str,
    label: str,
    type: TagType = "gray",
    size: Literal["md", "sm", "lg"] = "md",
    icon: str | Tag | None = None,
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon tag that acts as a button. Its input counts its clicks."""
    check_choice(type, "type", TAG_TYPES)
    check_choice(size, "size", TAG_SIZES)
    shared, icon_tag = _tag_attrs(size, disabled, icon)
    return build_carbon_tag("cds-operational-tag", icon_tag, attrs={"id": resolve_id(id), "type": type, "text": _text(label), **shared, **kwargs})


def update_carbon_tag(
    id: str,
    label: Optional[str] = None,
    type: Optional[TagType] = None,
    selected: Optional[bool] = None,
    disabled: Optional[bool] = None,
    session: Optional[Session] = None,
) -> None:
    """Change an interactive tag (dismissible, selectable or operational)
    from the server."""
    message: dict[str, Any] = {}
    if label is not None:
        message["text"] = _text(label)
    if type is not None:
        message["type"] = check_choice(type, "type", TAG_TYPES)
    if selected is not None:
        message["selected"] = check_bool(selected, "selected")
    if disabled is not None:
        message["disabled"] = check_bool(disabled, "disabled")
    require_active_session(session).send_input_message(id, message)


# ------------------------------------------------------------------ tiles


def carbon_tile(*args: TagChild, href: Optional[str] = None, id: Optional[str] = None, **kwargs: TagAttrValue) -> Tag:
    """A Carbon tile: a box for content. With ``href``, the whole tile is a
    link."""
    if href is not None and not isinstance(href, str):
        raise TypeError("`href` must be a single string or None.")
    return build_carbon_tag("cds-tile" if href is None else "cds-clickable-tile", *args, attrs={"id": _id(id), "href": href, **kwargs})


def carbon_expandable_tile(
    summary: TagChild,
    *args: TagChild,
    expanded: bool = False,
    interactive: bool = False,
    id: Optional[str] = None,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon tile that expands to show more. With an ``id``, it's an input:
    True while it's expanded.

    Parameters
    ----------
    summary
        What it shows while collapsed.
    *args
        What it adds when expanded.
    interactive
        Whether the content has its own controls (links, inputs): then only
        the tile's button expands it.
    """
    check_bool(expanded, "expanded")
    check_bool(interactive, "interactive")
    return build_carbon_tag(
        "cds-expandable-tile",
        Tag("cds-tile-above-the-fold-content", {"slot": "above-the-fold-content"}, summary),
        Tag("cds-tile-below-the-fold-content", *args),
        attrs={"id": _id(id), "expanded": expanded, "with-interactive": interactive, **kwargs},
    )


def update_carbon_expandable_tile(id: str, expanded: bool, session: Optional[Session] = None) -> None:
    """Expand or collapse a :func:`carbon_expandable_tile` from the server."""
    require_active_session(session).send_input_message(id, {"expanded": check_bool(expanded, "expanded")})


# -------------------------------------------------------------- accordion


def carbon_accordion_item(title: TagChild, *args: TagChild, open: bool = False, disabled: bool = False, id: Optional[str] = None, **kwargs: TagAttrValue) -> Tag:
    """An item of a :func:`carbon_accordion`: a title that opens to show its
    content. With an ``id``, it's an input: True while it's open."""
    check_bool(open, "open")
    check_bool(disabled, "disabled")
    # The title in Carbon's `title` slot, not the `title` attribute: that's
    # also the browser's hover tooltip, which would cover the whole item
    return build_carbon_tag(
        "cds-accordion-item",
        tags.span(title, slot="title"),
        *args,
        attrs={"id": _id(id), "open": open, "disabled": disabled, **kwargs},
    )


def update_carbon_accordion_item(id: str, open: bool, session: Optional[Session] = None) -> None:
    """Open or close a :func:`carbon_accordion_item` from the server."""
    require_active_session(session).send_input_message(id, {"open": check_bool(open, "open")})


def carbon_accordion(
    *args: Tag,
    size: Literal["md", "sm", "lg"] = "md",
    align: Literal["end", "start"] = "end",
    flush: bool = False,
    id: Optional[str] = None,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon accordion: a list of :func:`carbon_accordion_item`s."""
    check_choice(size, "size", TAG_SIZES)
    check_choice(align, "align", ("end", "start"))
    check_bool(flush, "flush")
    if not args:
        raise ValueError("carbon_accordion() needs at least one carbon_accordion_item().")
    if not all(isinstance(item, Tag) and item.name == "cds-accordion-item" for item in args):
        raise TypeError("Every argument to carbon_accordion() must be a carbon_accordion_item().")
    # Carbon passes size, alignment and flush on to the items itself
    return build_carbon_tag("cds-accordion", *args, attrs={"id": _id(id), "size": size, "alignment": align, "isflush": flush, **kwargs})
