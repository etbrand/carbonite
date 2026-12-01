"""Basic inputs: the button and the text input, with their update functions.
Their Shiny bindings are the R package's (srcjs/bindings/), so the markup and
update messages are the same."""

from __future__ import annotations

from typing import Any, Literal, Optional

from htmltools import Tag, TagAttrValue, TagChild
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._icons import slot_icon
from ._utils import build_carbon_tag, check_choice, drop_none, hide_label_attr

ButtonKind = Literal["primary", "secondary", "tertiary", "ghost", "danger", "danger-tertiary", "danger-ghost"]
BUTTON_KINDS = ("primary", "secondary", "tertiary", "ghost", "danger", "danger-tertiary", "danger-ghost")
BUTTON_SIZES = ("md", "xs", "sm", "lg", "xl", "2xl")
INPUT_SIZES = ("md", "xs", "sm", "lg")


def carbon_button(
    id: str,
    label: TagChild,
    icon: str | Tag | None = None,
    kind: ButtonKind = "primary",
    size: Literal["md", "xs", "sm", "lg", "xl", "2xl"] = "md",
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon button. Its input, ``input.<id>()``, counts its clicks, like
    :func:`shiny.ui.input_action_button`.

    Parameters
    ----------
    id
        The input's id.
    label
        The button's label.
    icon
        An icon after the label: a name or a :func:`carbon_icon`.
    kind
        Carbon's button style.
    size
        The button's height.
    **kwargs
        More attributes for the ``cds-button``.
    """
    check_choice(kind, "kind", BUTTON_KINDS)
    check_choice(size, "size", BUTTON_SIZES)
    return build_carbon_tag(
        "cds-button",
        slot_icon(icon) if icon is not None else None,
        label,
        attrs={"id": resolve_id(id), "kind": kind, "size": size, **kwargs},
    )


def update_carbon_button(
    id: str,
    label: Optional[str] = None,
    kind: Optional[ButtonKind] = None,
    size: Optional[str] = None,
    icon: str | Tag | Literal[False] | None = None,
    session: Optional[Session] = None,
    **kwargs: Any,
) -> None:
    """Change a :func:`carbon_button` from the server. ``icon=False`` removes
    its icon. Other keyword arguments set the element's properties of those
    names, e.g. ``disabled=True`` (as R's ``...``)."""
    session = require_active_session(session)
    if kind is not None:
        check_choice(kind, "kind", BUTTON_KINDS)
    if size is not None:
        check_choice(size, "size", BUTTON_SIZES)
    # Sent as SVG markup (rendered here, like the first icon), or "" to remove
    icon_markup = "" if icon is False else str(slot_icon(icon)) if icon is not None else None
    session.send_input_message(id, kwargs | drop_none({"label": label, "kind": kind, "size": size, "icon": icon_markup}))


def carbon_text_input(
    id: str,
    label: TagChild = None,
    value: Optional[str] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    hide_label: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon text input. Its input, ``input.<id>()``, is its text, updated
    as the user types.

    Parameters
    ----------
    id
        The input's id.
    label
        The label above the box.
    value
        The starting text.
    size
        The box's height.
    placeholder
        Text shown in the empty box.
    helper_text
        Text under the box.
    hide_label
        Hide the label visually; it still names the input for screen readers
        (Carbon's ``hide-label``). Needs a ``label``: use it rather than an
        ``aria_label``, which can't reach the input inside the Carbon element.
    **kwargs
        More attributes for the ``cds-text-input``.
    """
    hide_label = hide_label_attr(hide_label, label, kwargs)
    check_choice(size, "size", INPUT_SIZES)
    return build_carbon_tag(
        "cds-text-input",
        attrs={
            "id": resolve_id(id),
            "label": label,
            "hide-label": hide_label,
            "value": value,
            "size": size,
            "placeholder": placeholder,
            "helper-text": helper_text,
            **kwargs,
        },
    )


def update_carbon_text_input(
    id: str,
    value: Optional[str] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
    **kwargs: Any,
) -> None:
    """Change a :func:`carbon_text_input` from the server. Other keyword
    arguments set the element's properties of those names, e.g.
    ``disabled=True`` (as R's ``...``)."""
    session = require_active_session(session)
    session.send_input_message(id, kwargs | drop_none({"value": value, "placeholder": placeholder, "helperText": helper_text}))
