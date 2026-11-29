"""Toasts for the `Notifications` area: set its `toast` prop from a callback."""

from __future__ import annotations

import uuid
from typing import Any, Literal

_KINDS = ("info", "success", "warning", "error")


def toast(
    title: Any,
    subtitle: Any = None,
    kind: Literal["info", "success", "warning", "error"] = "info",
    duration: float | None = 5,
    caption: Any = None,
    close_button: bool = True,
    low_contrast: bool = False,
    id: str | None = None,
) -> dict[str, Any]:
    """A toast notification, to send to a `Notifications` area.

    Return it from a callback whose output is the area's `toast` prop:

        @app.callback(Output("toasts", "toast", allow_duplicate=True), Input("save", "n_clicks"), prevent_initial_call=True)
        def saved(_):
            return dc.toast("Saved", subtitle="3 rows updated", kind="success")

    Args:
        title: The message's title, in bold.
        subtitle: Text after the title.
        kind: "info", "success", "warning" or "error", which sets its colour
            and icon.
        duration: Seconds until it closes by itself; None to stay until the
            user closes it.
        caption: Small text under the message, e.g. a time.
        close_button: Whether it has a close button.
        low_contrast: Whether to use Carbon's low-contrast style.
        id: Its id, to replace it with another toast of the same id or remove
            it with `remove_toast()`. A random one by default.

    Returns:
        The toast, as a dict.
    """
    if kind not in _KINDS:
        raise ValueError(f"kind must be one of {', '.join(map(repr, _KINDS))}, not {kind!r}.")
    if duration is not None and (isinstance(duration, bool) or not isinstance(duration, (int, float)) or duration <= 0):
        raise ValueError(f"duration must be a positive number of seconds, or None, not {duration!r}.")

    return {
        "id": id if id is not None else f"toast-{uuid.uuid4().hex[:12]}",
        "title": title,
        "subtitle": subtitle,
        "caption": caption,
        "kind": kind,
        "duration": duration,
        "close_button": close_button,
        "low_contrast": low_contrast,
    }


def remove_toast(id: str) -> dict[str, Any]:
    """Remove the toast with this id from a `Notifications` area.

    Return it from a callback whose output is the area's `toast` prop.

    Args:
        id: The toast's id, as given to (or returned in) `toast()`.

    Returns:
        The removal, as a dict.
    """
    return {"id": id, "action": "remove"}
