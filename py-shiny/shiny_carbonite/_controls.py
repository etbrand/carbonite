"""The content switcher, menus (menu button, overflow menu) and the file
uploader. Their Shiny bindings are the R package's (srcjs/), so the markup and
update messages are the same."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal, Optional, Sequence

from htmltools import Tag, TagChild, TagList, tags
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._icons import slot_icon
from ._utils import build_carbon_tag, check_bool, check_choice, drop_none

# ------------------------------------------------------- content switcher


@dataclass
class CarbonSwitch:
    """One option of :func:`carbon_content_switcher`, made by
    :func:`carbon_switch`."""

    value: str
    label: TagChild
    content: tuple[TagChild, ...] = field(default_factory=tuple)
    icon: str | Tag | None = None
    disabled: bool = False


def carbon_switch(value: str, label: Optional[TagChild] = None, *args: TagChild, icon: str | Tag | None = None, disabled: bool = False) -> CarbonSwitch:
    """An option for :func:`carbon_content_switcher`: its value, its label
    (defaults to the value), and optionally a panel's content, shown while
    it's selected. With ``icon``, an icon-only option whose label is its
    tooltip."""
    if not isinstance(value, str) or not value:
        raise ValueError("`value` must be a single non-empty string.")
    return CarbonSwitch(value, value if label is None else label, args, icon, check_bool(disabled, "disabled"))


def carbon_content_switcher(
    id: str,
    *args: CarbonSwitch,
    selected: Optional[str] = None,
    size: Literal["md", "sm", "lg"] = "md",
    low_contrast: bool = False,
) -> Tag | TagList:
    """A Carbon content switcher: a row of options, one selected at a time,
    each optionally showing its panel. Its input is the selected option's
    value.

    Parameters
    ----------
    *args
        :func:`carbon_switch` options: at least two, all with an icon or none.
    selected
        The selected option's value. Defaults to the first enabled option.
    """
    check_choice(size, "size", ("md", "sm", "lg"))
    check_bool(low_contrast, "low_contrast")
    switches = [switch for switch in args if switch is not None]
    if not all(isinstance(switch, CarbonSwitch) for switch in switches):
        raise TypeError("Every option must be created with carbon_switch().")
    if len(switches) < 2:
        raise ValueError("A content switcher needs at least two carbon_switch()es.")
    values = [switch.value for switch in switches]
    duplicated = sorted({v for v in values if values.count(v) > 1})
    if duplicated:
        raise ValueError(f"Option values must be unique; duplicated: {', '.join(duplicated)}.")
    has_icon = [switch.icon is not None for switch in switches]
    if any(has_icon) and not all(has_icon):
        raise ValueError("Give every carbon_switch() an `icon`, or none: Carbon's icon-only switcher needs all of them.")
    enabled = [switch.value for switch in switches if not switch.disabled]
    if not enabled:
        raise ValueError("At least one option must be enabled.")
    if selected is None:
        selected = enabled[0]
    elif selected not in values:
        raise ValueError(f"`selected` must be one of the options' values: {', '.join(values)}.")
    elif selected not in enabled:
        raise ValueError("`selected` can't be a disabled option.")

    resolved = resolve_id(id)
    has_panels = any(switch.content for switch in switches)
    panel_ids = [f"{resolved}-panel-{i}" for i in range(1, len(switches) + 1)]

    items = []
    for switch, panel_id, icon_only in zip(switches, panel_ids, has_icon):
        content: list[TagChild] = (
            [slot_icon(switch.icon, slot=None), tags.span(switch.label, slot="tooltip-content")]  # type: ignore[arg-type]
            if icon_only
            # In an element, so carbonite.scss can grey out disabled options
            else [tags.span(switch.label, class_="carbonite-switch-label")]
        )
        items.append(
            Tag(
                "cds-content-switcher-item",
                {
                    "value": switch.value,
                    "target": panel_id if has_panels else None,
                    "selected": switch.value == selected,
                    "disabled": switch.disabled,
                    "icon": icon_only,
                },
                *content,
            )
        )

    switcher = build_carbon_tag(
        "cds-content-switcher",
        *items,
        attrs={
            "id": resolved,
            "value": selected,
            # Carbon selects by position among the enabled options when it
            # first renders, overriding `value`
            "selected-index": enabled.index(selected),
            "size": size if size != "md" else None,
            "low-contrast": low_contrast,
        },
    )
    if not has_panels:
        return switcher

    # Carbon shows the selected option's panel by toggling `hidden` on its
    # target; start the others hidden so they don't flash before it loads
    panels = [
        tags.div(*switch.content, id=panel_id, class_="carbonite-switcher-panel", role="tabpanel", hidden=switch.value != selected)
        for switch, panel_id in zip(switches, panel_ids)
    ]
    return TagList(switcher, *panels)


def update_carbon_content_switcher(id: str, selected: str, session: Optional[Session] = None) -> None:
    """Select an option of a :func:`carbon_content_switcher` from the
    server."""
    if not isinstance(selected, str):
        raise TypeError("`selected` must be a single string.")
    require_active_session(session).send_input_message(id, {"value": selected})


# ------------------------------------------------------------------ menus


def carbon_menu_item(
    value: str,
    label: Optional[TagChild] = None,
    icon: str | Tag | None = None,
    shortcut: Optional[str] = None,
    disabled: bool = False,
    danger: bool = False,
) -> Tag:
    """An item of a :func:`carbon_menu_button` or :func:`carbon_overflow_menu`:
    choosing it sets the menu's input to ``value``.

    Parameters
    ----------
    label
        Its text; defaults to ``value``.
    shortcut
        Text shown at the right, e.g. ``"Ctrl+C"``.
    danger
        Whether it's a destructive action, shown in red.
    """
    if not isinstance(value, str) or not value:
        raise ValueError("`value` must be a single non-empty string.")
    check_bool(disabled, "disabled")
    check_bool(danger, "danger")
    return build_carbon_tag(
        "cds-menu-item",
        slot_icon(icon, slot="render-icon") if icon is not None else None,
        attrs={
            "label": value if label is None else label,
            "data-value": value,
            "shortcut": shortcut,
            "kind": "danger" if danger else None,
            "disabled": disabled,
        },
    )


def carbon_menu_divider() -> Tag:
    """A line between groups of menu items."""
    return build_carbon_tag("cds-menu-item-divider")


def carbon_submenu(label: str, *args: Tag, icon: str | Tag | None = None) -> Tag:
    """A menu item that opens a submenu of more items."""
    items = _check_menu_items(args)
    return build_carbon_tag(
        "cds-menu-item",
        slot_icon(icon, slot="render-icon") if icon is not None else None,
        # cds-menu-item draws the submenu's cds-menu itself, around this slot
        Tag("cds-menu-item-group", {"slot": "submenu", "label": label}, *items),
        attrs={"label": label},
    )


def _flatten(items: Sequence[object]) -> list[object]:
    out: list[object] = []
    for item in items:
        if item is None:
            continue
        if isinstance(item, (TagList, list, tuple)):
            out += _flatten(list(item))
        else:
            out.append(item)
    return out


def _check_menu_items(items: Sequence[object]) -> list[Tag]:
    flat = _flatten(items)
    if not all(isinstance(item, Tag) and item.name in ("cds-menu-item", "cds-menu-item-divider") for item in flat):
        raise TypeError("Menu items must be carbon_menu_item()s, carbon_menu_divider()s, or carbon_submenu()s.")
    return flat  # type: ignore[return-value]


def _menu_values(items: Sequence[Tag]) -> list[str]:
    values: list[str] = []
    for item in items:
        if item.attrs.get("data-value") is not None:
            values.append(str(item.attrs["data-value"]))
        for child in item.children:
            if isinstance(child, Tag) and child.name == "cds-menu-item-group":
                values += _menu_values([c for c in child.children if isinstance(c, Tag)])
    return values


def _menu_tag(items: Sequence[object], label: TagChild) -> Tag:
    checked = _check_menu_items(items)
    if not checked:
        raise ValueError("A menu needs at least one item.")
    values = _menu_values(checked)
    duplicated = sorted({v for v in values if values.count(v) > 1})
    if duplicated:
        raise ValueError(f"Menu item values must be unique; duplicated: {', '.join(duplicated)}.")
    return Tag("cds-menu", {"label": label}, *checked)


def carbon_menu_button(
    id: str,
    label: str,
    *args: Tag,
    kind: Literal["primary", "tertiary", "ghost"] = "primary",
    size: Literal["lg", "md", "sm", "xs"] = "lg",
    menu_alignment: Literal["bottom", "bottom-start", "bottom-end", "top", "top-start", "top-end"] = "bottom",
    disabled: bool = False,
) -> Tag:
    """A Carbon menu button: a button that opens a menu of
    :func:`carbon_menu_item`s. Its input is the chosen item's value, reported
    every time one is chosen, even the same one again (use
    ``@reactive.event``)."""
    check_choice(kind, "kind", ("primary", "tertiary", "ghost"))
    check_choice(size, "size", ("lg", "md", "sm", "xs"))
    check_choice(menu_alignment, "menu_alignment", ("bottom", "bottom-start", "bottom-end", "top", "top-start", "top-end"))
    check_bool(disabled, "disabled")
    return build_carbon_tag(
        "cds-menu-button",
        _menu_tag(args, label),
        attrs={
            "id": resolve_id(id),
            # Marks it for the input binding (srcjs/bindings/carbon-menu.js)
            "class": "carbonite-menu",
            "label": label,
            "kind": kind,
            "size": size,
            "menu-alignment": menu_alignment,
            "disabled": disabled,
        },
    )


def carbon_overflow_menu(
    id: str,
    *args: Tag,
    label: str = "Options",
    icon: str | Tag = "overflow-menu--vertical",
    size: Literal["md", "lg", "sm", "xs"] = "md",
    menu_alignment: Literal["bottom-start", "bottom", "bottom-end", "top-start", "top", "top-end"] = "bottom-start",
    disabled: bool = False,
) -> Tag:
    """A Carbon overflow menu: an icon button (three dots) that opens a menu
    of :func:`carbon_menu_item`s. Its input works as for
    :func:`carbon_menu_button`."""
    check_choice(size, "size", ("md", "lg", "sm", "xs"))
    check_choice(menu_alignment, "menu_alignment", ("bottom-start", "bottom", "bottom-end", "top-start", "top", "top-end"))
    check_bool(disabled, "disabled")
    return build_carbon_tag(
        "cds-overflow-menu",
        slot_icon(icon, slot="icon"),
        _menu_tag(args, label),
        attrs={
            "id": resolve_id(id),
            "class": "carbonite-menu",
            "label": label,
            "size": size,
            "menu-alignment": menu_alignment,
            "disabled": disabled,
            # Carbon's newer overflow menu, which takes a cds-menu like
            # cds-menu-button does
            "enable-v12-overflowmenu": True,
        },
    )


def update_carbon_menu(id: str, label: Optional[str] = None, disabled: Optional[bool] = None, session: Optional[Session] = None) -> None:
    """Change a :func:`carbon_menu_button` or :func:`carbon_overflow_menu`
    from the server: its label, or whether it's disabled."""
    if disabled is not None:
        check_bool(disabled, "disabled")
    require_active_session(session).send_input_message(id, drop_none({"label": label, "disabled": disabled}))


# ---------------------------------------------------------- file uploader


def carbon_file_uploader(
    id: str,
    label: Optional[TagChild] = None,
    description: Optional[TagChild] = None,
    button_label: Optional[str] = None,
    multiple: bool = False,
    accept: Optional[str | Sequence[str]] = None,
    drop_zone: bool = False,
    button_kind: Literal["primary", "secondary", "tertiary", "ghost"] = "primary",
    size: Literal["md", "sm", "lg"] = "md",
    disabled: bool = False,
) -> Tag:
    """A Carbon file uploader, in front of Shiny's own file upload: its input
    is what :func:`shiny.ui.input_file`'s is, a list of dicts (``name``,
    ``size``, ``type``, ``datapath``), or None before an upload.

    Parameters
    ----------
    accept
        The file types to accept: extensions (``".csv"``) and/or MIME types
        (``"image/*"``).
    drop_zone
        Whether to show a drop area for dragging files onto, instead of a
        button.
    """
    button_kind = check_choice(button_kind, "button_kind", ("primary", "secondary", "tertiary", "ghost"))  # type: ignore[assignment]
    check_choice(size, "size", ("md", "sm", "lg"))
    for name, value in (("multiple", multiple), ("drop_zone", drop_zone), ("disabled", disabled)):
        check_bool(value, name)
    if accept is not None:
        accepted = [accept] if isinstance(accept, str) else list(accept)
        if not accepted or not all(isinstance(a, str) for a in accepted):
            raise ValueError('`accept` must be file extensions and/or MIME types, e.g. ".csv".')
        accept = ",".join(accepted)

    if button_label is None:
        button_label = "Drag and drop files here or click to upload" if drop_zone else "Add files" if multiple else "Add file"

    chooser = (
        Tag("cds-file-uploader-drop-container", {"accept": accept, "multiple": multiple, "disabled": disabled}, button_label)
        if drop_zone
        else Tag(
            "cds-file-uploader-button",
            {"accept": accept, "multiple": multiple, "disabled": disabled, "button-kind": button_kind, "size": size},
            button_label,
        )
    )
    resolved = resolve_id(id)
    # Uploads go through Shiny's own file input: srcjs/file-uploader.js hands
    # the files chosen in Carbon's UI to the hidden <input type="file">, which
    # Shiny binds and uploads exactly as for input_file()
    return build_carbon_tag(
        "div",
        Tag("cds-file-uploader", {"label-title": label, "label-description": description, "disabled": disabled}, chooser),
        tags.input(
            type="file",
            id=resolved,
            name=resolved,
            class_="carbonite-file-uploader__input",
            multiple=multiple,
            accept=accept,
            hidden=True,
            tabindex="-1",
            aria_hidden="true",
        ),
        tags.div(tags.div(class_="progress-bar"), id=f"{resolved}_progress", class_="shiny-file-input-progress carbonite-file-uploader__progress", hidden=True),
        attrs={"class": "carbonite-file-uploader", "data-size": size, "data-multiple": multiple},
    )
