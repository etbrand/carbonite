"""Feedback: the progress indicator and bar, the popover, the modal and
notifications. Their browser side is the R package's (srcjs/), so the markup
and messages are the same."""

from __future__ import annotations

import math
import random
import re
from typing import Any, Literal, Optional

from htmltools import Tag, TagAttrValue, TagChild, tags
from shiny.module import resolve_id
from shiny.session import Session, require_active_session
from shiny.ui import insert_ui, remove_ui

from ._utils import build_carbon_tag, check_bool, check_choice

# ------------------------------------------------------ progress indicator


def carbon_progress_step(label: str, secondary_label: Optional[str] = None, invalid: bool = False, disabled: bool = False) -> Tag:
    """A step of a :func:`carbon_progress_indicator`."""
    if not isinstance(label, str):
        raise TypeError("`label` must be a single string.")
    check_bool(invalid, "invalid")
    check_bool(disabled, "disabled")
    return Tag(
        "cds-progress-step",
        {
            "label": label,
            # The step icon's accessible name
            "description": label,
            "secondary-label": secondary_label,
            "invalid": invalid,
            "disabled": disabled,
        },
    )


def carbon_progress_indicator(
    id: Optional[str] = None,
    *args: str | Tag,
    current: int = 1,
    vertical: bool = False,
    space_equally: bool = False,
    clickable: bool = False,
) -> Tag:
    """A Carbon progress indicator: the steps of a task, showing which are
    done. With an ``id``, its input is the current step's number, from 1;
    with ``clickable=True``, the user can click a step to go to it.

    Parameters
    ----------
    *args
        The steps: strings (their labels) or :func:`carbon_progress_step`s.
    current
        The current step's number, from 1.
    """
    steps = [carbon_progress_step(step) if isinstance(step, str) else step for step in args if step is not None]
    if not all(isinstance(step, Tag) and step.name == "cds-progress-step" for step in steps):
        raise TypeError("Steps must be strings or carbon_progress_step()s.")
    if not steps:
        raise ValueError("A progress indicator needs at least one step.")
    if not isinstance(current, int) or isinstance(current, bool) or not 1 <= current <= len(steps):
        raise ValueError(f"`current` must be a step number, from 1 to {len(steps)}.")
    for name, value in (("vertical", vertical), ("space_equally", space_equally), ("clickable", clickable)):
        check_bool(value, name)
    if clickable and id is None:
        raise ValueError("`clickable=True` needs an `id`.")
    return build_carbon_tag(
        "cds-progress-indicator",
        *steps,
        attrs={
            "id": resolve_id(id) if id is not None else None,
            # Carbon counts steps from 0
            "current-index": current - 1,
            "vertical": vertical,
            "space-equally": space_equally,
            # The binding makes the steps clickable (Carbon wants a JS callback)
            "data-clickable": clickable,
        },
    )


def update_carbon_progress_indicator(id: str, current: int, session: Optional[Session] = None) -> None:
    """Move a :func:`carbon_progress_indicator` to a step (from 1) from the
    server."""
    if not isinstance(current, int) or isinstance(current, bool) or current < 1:
        raise ValueError("`current` must be a step number, from 1.")
    require_active_session(session).send_input_message(id, {"current": current})


# ----------------------------------------------------------- progress bar


def _check_progress_value(value: Optional[float], max: float) -> None:
    if isinstance(max, bool) or not isinstance(max, (int, float)) or math.isnan(max) or max <= 0:
        raise ValueError("`max` must be a positive number.")
    if value is not None and not (isinstance(value, float) and math.isnan(value)):
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not 0 <= value <= max:
            raise ValueError(f"`value` must be a number from 0 to `max` ({max}), or None.")


def carbon_progress_bar(
    id: str,
    label: str,
    value: Optional[float] = None,
    max: float = 100,
    helper_text: Optional[str] = None,
    status: Literal["active", "finished", "error"] = "active",
    type: Literal["default", "inline", "indented"] = "default",
    size: Literal["big", "small"] = "big",
    hide_label: bool = False,
) -> Tag:
    """A Carbon progress bar. Move it from the server with
    :func:`update_carbon_progress_bar`; with ``value=None`` it's
    indeterminate (an animation, for work of unknown length)."""
    check_choice(status, "status", ("active", "finished", "error"))
    check_choice(type, "type", ("default", "inline", "indented"))
    check_choice(size, "size", ("big", "small"))
    _check_progress_value(value, max)
    check_bool(hide_label, "hide_label")
    return build_carbon_tag(
        "cds-progress-bar",
        attrs={
            "id": resolve_id(id),
            "label": label,
            "value": value,
            "max": max,
            "helper-text": helper_text,
            "status": status,
            "type": type,
            "size": size,
            "hide-label": hide_label,
        },
    )


def update_carbon_progress_bar(
    id: str,
    value: Optional[float] = None,
    max: Optional[float] = None,
    label: Optional[str] = None,
    helper_text: Optional[str] = None,
    status: Optional[Literal["active", "finished", "error"]] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_progress_bar` from the server, straight away
    (so the bar moves during a long computation). ``value=math.nan`` makes it
    indeterminate."""
    session = require_active_session(session)
    message: dict[str, Any] = {"id": session.ns(id)}
    if value is not None:
        if isinstance(value, float) and math.isnan(value):
            # Indeterminate: JSON null
            message["value"] = None
        else:
            _check_progress_value(value, math.inf if max is None else max)
            message["value"] = value
    if max is not None:
        _check_progress_value(None, max)
        message["max"] = max
    if label is not None:
        message["label"] = label
    if helper_text is not None:
        message["helperText"] = helper_text
    if status is not None:
        message["status"] = check_choice(status, "status", ("active", "finished", "error"))
    # Sent straight away, as R's session$sendCustomMessage() does, so the bar
    # moves during a long computation in a plain (not async) function.
    # session.send_custom_message() is async; Shiny's own sync senders
    # (notifications, progress) use this.
    session._send_message_sync({"custom": {"carbonite-progress-bar": message}})


# ---------------------------------------------------------------- popover

POPOVER_ALIGNMENTS = (
    "bottom", "bottom-start", "bottom-end", "top", "top-start", "top-end",
    "left", "left-start", "left-end", "right", "right-start", "right-end",
)  # fmt: skip


def carbon_popover(
    trigger: TagChild,
    *args: TagChild,
    id: Optional[str] = None,
    open: bool = False,
    align: str = "bottom",
    autoalign: bool = False,
    caret: bool = True,
    high_contrast: bool = False,
    drop_shadow: bool = True,
    padded: bool = True,
) -> Tag:
    """A Carbon popover: a small panel of content that opens next to its
    ``trigger`` when it's clicked; clicking elsewhere or pressing Escape
    closes it. With an ``id``, its input is True while it's open, and
    :func:`update_carbon_popover` opens or closes it."""
    check_choice(align, "align", POPOVER_ALIGNMENTS)
    for name, value in (("open", open), ("autoalign", autoalign), ("caret", caret), ("high_contrast", high_contrast), ("drop_shadow", drop_shadow), ("padded", padded)):
        check_bool(value, name)
    # Carbon treats the first element in the default slot as the trigger
    if not isinstance(trigger, Tag):
        trigger = tags.span(trigger, class_="carbonite-popover__trigger")
    return build_carbon_tag(
        "cds-popover",
        trigger,
        Tag("cds-popover-content", {"slot": "content"}, tags.div(*args, class_="carbonite-popover__body" if padded else None)),
        attrs={
            "id": resolve_id(id) if id is not None else None,
            # srcjs/popover.js opens and closes it when the trigger is clicked
            "class": "carbonite-popover",
            "open": open,
            "align": align,
            "autoalign": autoalign,
            # Carbon's attribute name for highContrast (no dash)
            "highcontrast": high_contrast,
            # `caret` and `dropShadow` default to true, and a boolean
            # attribute can't turn them off; srcjs/popover.js sets them
            "data-caret": None if caret else "false",
            "data-drop-shadow": None if drop_shadow else "false",
        },
    )


def update_carbon_popover(id: str, open: bool, session: Optional[Session] = None) -> None:
    """Open or close a :func:`carbon_popover` from the server."""
    require_active_session(session).send_input_message(id, {"open": check_bool(open, "open")})


# ------------------------------------------------------------------ modal


def carbon_modal(
    *args: TagChild,
    title: Optional[TagChild] = None,
    label: Optional[TagChild] = None,
    footer: TagChild | Literal[False] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    easy_close: bool = True,
) -> Tag:
    """A Carbon modal dialog, shown with :func:`show_carbon_modal` (like
    :func:`shiny.ui.modal` and :func:`shiny.ui.modal_show`).

    Parameters
    ----------
    title
        The heading.
    label
        A label above the heading.
    footer
        Buttons for the footer: :func:`carbon_button`s and
        :func:`carbon_modal_close_button`s, with the primary action last.
        Defaults to a Cancel button; ``False`` for no footer.
    easy_close
        Whether a click outside the modal closes it.
    """
    check_choice(size, "size", ("md", "xs", "sm", "lg"))
    check_bool(easy_close, "easy_close")
    if footer is None:
        footer = carbon_modal_close_button()
    return build_carbon_tag(
        "cds-modal",
        Tag(
            "cds-modal-header",
            Tag("cds-modal-close-button"),
            Tag("cds-modal-label", label) if label is not None else None,
            Tag("cds-modal-heading", title) if title is not None else None,
        ),
        Tag("cds-modal-body", *args),
        Tag("cds-modal-footer", footer) if footer is not False else None,
        attrs={
            # show_carbon_modal() inserts the modal into the page already open
            "open": True,
            "size": size,
            "prevent-close-on-click-outside": not easy_close,
            "aria-label": "Dialog" if title is None else None,
        },
    )


def carbon_modal_close_button(label: str = "Cancel", kind: Literal["secondary", "primary", "tertiary", "ghost", "danger"] = "secondary") -> Tag:
    """A footer button that closes its :func:`carbon_modal`."""
    check_choice(kind, "kind", ("secondary", "primary", "tertiary", "ghost", "danger"))
    # Carbon closes the enclosing cds-modal when an element with this
    # attribute is clicked
    return build_carbon_tag("cds-button", label, attrs={"kind": kind, "data-modal-close": True})


def show_carbon_modal(ui: Tag, session: Optional[Session] = None) -> None:
    """Show a :func:`carbon_modal` (replacing one showing). It's removed from
    the page once the user closes it."""
    if not isinstance(ui, Tag) or ui.name != "cds-modal":
        raise TypeError("`ui` must be a carbon_modal().")
    session = require_active_session(session)
    remove_carbon_modal(session=session)
    insert_ui(tags.div(ui, class_="carbon-modal-wrapper"), selector="body", where="beforeEnd", session=session)


def remove_carbon_modal(session: Optional[Session] = None) -> None:
    """Remove the modal shown by :func:`show_carbon_modal`."""
    remove_ui(".carbon-modal-wrapper", multiple=True, session=require_active_session(session))


# ---------------------------------------------------------- notifications

NOTIFICATION_KINDS = ("info", "success", "warning", "error")


def _notification_tag(name: str, title: TagChild, subtitle: TagChild, kind: str, close_button: bool, low_contrast: bool, attrs: dict[str, Any]) -> Tag:
    check_bool(close_button, "close_button")
    check_bool(low_contrast, "low_contrast")
    return build_carbon_tag(
        name,
        tags.span(title, slot="title"),
        tags.span(subtitle, slot="subtitle") if subtitle is not None else None,
        attrs={"kind": kind, "hide-close-button": not close_button, "low-contrast": low_contrast, **attrs},
    )


def carbon_inline_notification(
    title: TagChild,
    subtitle: Optional[TagChild] = None,
    kind: Literal["info", "success", "warning", "error"] = "info",
    close_button: bool = True,
    low_contrast: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon inline notification: a message banner in the page."""
    check_choice(kind, "kind", NOTIFICATION_KINDS)
    return _notification_tag("cds-inline-notification", title, subtitle, kind, close_button, low_contrast, kwargs)


def show_carbon_notification(
    title: TagChild,
    subtitle: Optional[TagChild] = None,
    kind: Literal["info", "success", "warning", "error"] = "info",
    duration: Optional[float] = 5,
    caption: Optional[TagChild] = None,
    close_button: bool = True,
    low_contrast: bool = False,
    id: Optional[str] = None,
    session: Optional[Session] = None,
) -> str:
    """Show a Carbon toast notification in the window's top-right corner,
    like :func:`shiny.ui.notification_show`.

    Parameters
    ----------
    duration
        Seconds until it closes by itself; None to stay until closed.
    caption
        Small text under the message, e.g. a time.
    id
        Its id, to replace it with another or remove it with
        :func:`remove_carbon_notification`. A random one by default.

    Returns
    -------
    :
        The notification's id.
    """
    check_choice(kind, "kind", NOTIFICATION_KINDS)
    if duration is not None and (isinstance(duration, bool) or not isinstance(duration, (int, float)) or duration <= 0):
        raise ValueError("`duration` must be a positive number of seconds, or None.")
    session = require_active_session(session)
    if id is None:
        id = "carbonite-notification-" + "".join(random.choices("0123456789abcdef", k=12))
    else:
        if not isinstance(id, str) or not re.match(r"^[A-Za-z][A-Za-z0-9_-]*$", id):
            raise ValueError("`id` must be a single string of letters, digits, - and _, starting with a letter.")
        # Replace a notification already showing with this id
        remove_carbon_notification(id, session=session)

    toast = _notification_tag(
        "cds-toast-notification",
        title,
        subtitle,
        kind,
        close_button,
        low_contrast,
        # srcjs/notifications.js moves it into the stack and removes it once
        # closed
        {"id": id, "class": "carbonite-toast", "timeout": round(duration * 1000) if duration is not None else None},
    )
    if caption is not None:
        toast.append(tags.span(caption, slot="caption"))
    insert_ui(toast, selector="body", where="beforeEnd", immediate=True, session=session)
    return id


def remove_carbon_notification(id: str, session: Optional[Session] = None) -> None:
    """Remove a notification shown by :func:`show_carbon_notification`."""
    if not isinstance(id, str):
        raise TypeError("`id` must be a single string.")
    remove_ui(f"#{id}", immediate=True, session=require_active_session(session))
