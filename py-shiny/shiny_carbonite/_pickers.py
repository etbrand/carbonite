"""The slider, time picker and date pickers. Their Shiny bindings are the R
package's (srcjs/bindings/), so the markup and update messages are the same."""

from __future__ import annotations

import datetime
import re
from typing import Any, Literal, Optional, Sequence, Union

from htmltools import Tag, TagAttrValue, TagChild
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._utils import build_carbon_tag, check_bool, check_choice

Number = Union[int, float]
DateLike = Union[str, datetime.date]


def _check_number(value: object, arg: str) -> Number:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(f"`{arg}` must be a single number, not {value!r}.")
    return value


def _number(value: Number) -> Number:
    """A number as R writes it in an attribute: 2, not 2.0."""
    return int(value) if isinstance(value, float) and value.is_integer() else value


# ----------------------------------------------------------------- slider


def carbon_slider(
    id: str,
    label: TagChild,
    min: Number,
    max: Number,
    value: Number | Sequence[Number],
    step: Number = 1,
    hide_text_input: bool = False,
    min_label: Optional[str] = None,
    max_label: Optional[str] = None,
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon slider, with a number box. Like
    :func:`shiny.ui.input_slider`, a ``value`` of two numbers makes a range
    slider with two handles. Its input is the number, or the two (start,
    end); dragging is reported once the handle rests.

    Parameters
    ----------
    min, max
        The numbers at either end.
    value
        The starting number, or ``(start, end)`` for a range.
    step
        The step between numbers.
    hide_text_input
        Whether to hide the number box.
    min_label, max_label
        Text at either end of the track, instead of ``min`` and ``max``.
    """
    min = _check_number(min, "min")
    max = _check_number(max, "max")
    step = _check_number(step, "step")
    if min >= max:
        raise ValueError("`min` must be less than `max`.")
    if step <= 0:
        raise ValueError("`step` must be positive.")
    values = [value] if isinstance(value, (int, float)) else list(value)
    if len(values) not in (1, 2) or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in values):
        raise ValueError("`value` must be one number, or two for a range.")
    if any(v < min or v > max for v in values):
        raise ValueError(f"`value` must be between `min` ({min}) and `max` ({max}).")
    if len(values) == 2 and values[0] > values[1]:
        raise ValueError("A range `value` must be in order: start, then end.")
    check_bool(hide_text_input, "hide_text_input")
    check_bool(disabled, "disabled")

    range_ = len(values) == 2
    label_text = label if isinstance(label, str) else ""

    def box(**box_attrs: Any) -> Tag:
        return Tag("cds-slider-input", {"type": "number", **{name.replace("_", "-"): v for name, v in box_attrs.items()}})

    boxes = (
        # Carbon's two-handle slider takes the start's number box in the
        # `lower-input` slot, and recognises the end's by the id "upper"
        [box(slot="lower-input", aria_label=f"{label_text} start"), box(id="upper", aria_label=f"{label_text} end")]
        if range_
        else [box(aria_label=label_text)]
    )
    return build_carbon_tag(
        "cds-slider",
        *boxes,
        attrs={
            "id": resolve_id(id),
            "label-text": label,
            "min": _number(min),
            "max": _number(max),
            "step": _number(step),
            "value": _number(values[0]),
            "value-upper": _number(values[1]) if range_ else None,
            "min-label": min_label,
            "max-label": max_label,
            "hide-text-input": hide_text_input,
            "disabled": disabled,
            **kwargs,
        },
    )


def update_carbon_slider(
    id: str,
    value: Optional[Number | Sequence[Number]] = None,
    min: Optional[Number] = None,
    max: Optional[Number] = None,
    step: Optional[Number] = None,
    label: Optional[str] = None,
    disabled: Optional[bool] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_slider` from the server: its number (or both
    ends of a range), its limits, step, label, or whether it's disabled."""
    message: dict[str, Any] = {}
    if value is not None:
        values = [value] if isinstance(value, (int, float)) else list(value)
        if len(values) not in (1, 2) or not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in values):
            raise ValueError("`value` must be one number, or two for a range.")
        message["value"] = values if len(values) == 2 else values[0]
    if min is not None:
        message["min"] = _check_number(min, "min")
    if max is not None:
        message["max"] = _check_number(max, "max")
    if step is not None:
        message["step"] = _check_number(step, "step")
    if label is not None:
        message["labelText"] = label
    if disabled is not None:
        message["disabled"] = check_bool(disabled, "disabled")
    require_active_session(session).send_input_message(id, message)


# ------------------------------------------------------------ time picker

_TIME = re.compile(r"^([01]?[0-9]|2[0-3]):([0-5][0-9])$")


def _check_time(value: object, arg: str = "value") -> Optional[tuple[int, int]]:
    if value is None:
        return None
    if isinstance(value, datetime.time):
        return value.hour, value.minute
    match = _TIME.match(value) if isinstance(value, str) else None
    if not match:
        raise ValueError(f'`{arg}` must be a 24-hour time like "09:30" or "14:30".')
    return int(match[1]), int(match[2])


def carbon_time_picker(
    id: str,
    label: TagChild = "Select a time",
    value: Optional[str | datetime.time] = None,
    clock: Literal["12", "24"] = "12",
    size: Literal["md", "sm", "lg"] = "md",
    placeholder: str = "hh:mm",
    invalid_text: Optional[str] = None,
    disabled: bool = False,
) -> Tag:
    """A Carbon time picker: a box for the time, with AM/PM on a 12-hour
    clock. Its input is the time as a 24-hour ``"HH:MM"`` string (on either
    clock), or None while the box is empty or doesn't hold a time.

    Parameters
    ----------
    value
        The starting time: ``"HH:MM"`` (24-hour) or a ``datetime.time``.
    clock
        ``"12"`` (with AM/PM) or ``"24"``.
    invalid_text
        The message under a time that isn't valid. Defaults to an example for
        the clock.
    """
    check_choice(clock, "clock", ("12", "24"))
    check_choice(size, "size", ("md", "sm", "lg"))
    check_bool(disabled, "disabled")
    time = _check_time(value)

    twelve = clock == "12"
    if invalid_text is None:
        invalid_text = "Enter a time like 9:30, then choose AM or PM." if twelve else "Enter a 24-hour time like 14:30."

    text = None
    period = "AM"
    if time is not None:
        hour, minute = time
        if twelve:
            period = "PM" if hour >= 12 else "AM"
            text = f"{(hour + 11) % 12 + 1}:{minute:02d}"
        else:
            text = f"{hour:02d}:{minute:02d}"

    period_select = (
        Tag(
            "cds-time-picker-select",
            {"aria-label": "AM or PM", "value": period, "size": size, "disabled": disabled},
            Tag("cds-select-item", {"value": "AM"}, "AM"),
            Tag("cds-select-item", {"value": "PM"}, "PM"),
        )
        if twelve
        else None
    )
    return build_carbon_tag(
        "cds-time-picker",
        period_select,
        attrs={
            "id": resolve_id(id),
            "label-text": label,
            "value": text,
            "size": size,
            "placeholder": placeholder,
            "invalid-text": invalid_text,
            # srcjs/controllers/pickers.js parses the text by clock
            "data-clock": clock,
            # Carbon's default pattern is the 12-hour one
            "pattern": None if twelve else "([01]?[0-9]|2[0-3]):[0-5][0-9]",
            "disabled": disabled,
        },
    )


def update_carbon_time_picker(
    id: str,
    value: Optional[str | datetime.time] = None,
    label: Optional[str] = None,
    disabled: Optional[bool] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_time_picker` from the server: its time
    (``"HH:MM"``, or ``""`` to clear it), label, or whether it's disabled."""
    message: dict[str, Any] = {}
    if value is not None:
        if value == "":
            message["value"] = ""
        else:
            hour, minute = _check_time(value)  # type: ignore[misc]
            message["value"] = f"{hour:02d}:{minute:02d}"
    if label is not None:
        message["labelText"] = label
    if disabled is not None:
        message["disabled"] = check_bool(disabled, "disabled")
    require_active_session(session).send_input_message(id, message)


# ----------------------------------------------------------- date pickers


def _iso_date(value: Optional[DateLike], arg: str) -> Optional[str]:
    """A date as Carbon wants it: "YYYY-MM-DD"."""
    if value is None:
        return None
    if isinstance(value, datetime.datetime):
        return value.date().isoformat()
    if isinstance(value, datetime.date):
        return value.isoformat()
    if isinstance(value, str):
        try:
            return datetime.date.fromisoformat(value[:10]).isoformat()
        except ValueError:
            pass
    raise ValueError(f'`{arg}` must be a single date, e.g. "2026-01-31" or datetime.date.today().')


def _check_limits(min: Optional[str], max: Optional[str]) -> None:
    if min is not None and max is not None and min > max:
        raise ValueError("`min` must not be after `max`.")


def _date_picker_tag(id, value, min, max, date_format, disabled, inputs, attrs) -> Tag:
    if not isinstance(date_format, str):
        raise TypeError("`date_format` must be a single string.")
    check_bool(disabled, "disabled")
    return build_carbon_tag(
        "cds-date-picker",
        *inputs,
        attrs={
            "id": resolve_id(id),
            "value": value,
            "min-date": min,
            "max-date": max,
            "date-format": date_format,
            "disabled": disabled,
            **attrs,
        },
    )


def _date_input(kind: str, label: TagChild, placeholder: str, size: str) -> Tag:
    return Tag("cds-date-picker-input", {"kind": kind, "label-text": label, "placeholder": placeholder, "size": size})


def carbon_date_picker(
    id: str,
    label: TagChild,
    value: Optional[DateLike] = None,
    min: Optional[DateLike] = None,
    max: Optional[DateLike] = None,
    date_format: str = "m/d/Y",
    placeholder: str = "mm/dd/yyyy",
    size: Literal["md", "sm", "lg"] = "md",
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon date picker: a box for a date, with a calendar. Its input is
    a ``datetime.date``, or None, like :func:`shiny.ui.input_date`'s.

    Parameters
    ----------
    value, min, max
        The starting date and the earliest and latest that can be picked:
        ``"YYYY-MM-DD"`` strings or ``datetime.date``.
    date_format
        How the box shows dates, in Flatpickr's format: ``"m/d/Y"``,
        ``"d/m/Y"``, ``"Y-m-d"``, ...
    """
    check_choice(size, "size", ("md", "sm", "lg"))
    min_date, max_date = _iso_date(min, "min"), _iso_date(max, "max")
    _check_limits(min_date, max_date)
    return _date_picker_tag(
        id, _iso_date(value, "value"), min_date, max_date, date_format, disabled, [_date_input("single", label, placeholder, size)], kwargs
    )


def carbon_date_range_picker(
    id: str,
    label_start: TagChild = "Start date",
    label_end: TagChild = "End date",
    start: Optional[DateLike] = None,
    end: Optional[DateLike] = None,
    min: Optional[DateLike] = None,
    max: Optional[DateLike] = None,
    date_format: str = "m/d/Y",
    placeholder: str = "mm/dd/yyyy",
    size: Literal["md", "sm", "lg"] = "md",
    disabled: bool = False,
    **kwargs: TagAttrValue,
) -> Tag:
    """A Carbon date range picker: boxes for a start and an end date, with a
    calendar. Its input is the two dates (None for a missing end), like
    :func:`shiny.ui.input_date_range`'s; a range is reported once both ends
    are picked."""
    check_choice(size, "size", ("md", "sm", "lg"))
    start_date, end_date = _iso_date(start, "start"), _iso_date(end, "end")
    min_date, max_date = _iso_date(min, "min"), _iso_date(max, "max")
    _check_limits(min_date, max_date)
    if start_date is None and end_date is not None:
        raise ValueError("An `end` needs a `start`.")
    if start_date is not None and end_date is not None and start_date > end_date:
        raise ValueError("`start` must not be after `end`.")
    # Carbon's range value: "start/end"
    value = "/".join(d for d in (start_date, end_date) if d is not None) if start_date is not None else None
    inputs = [_date_input("from", label_start, placeholder, size), _date_input("to", label_end, placeholder, size)]
    return _date_picker_tag(id, value, min_date, max_date, date_format, disabled, inputs, kwargs)


def update_carbon_date_picker(
    id: str,
    value: Optional[DateLike | Sequence[Optional[DateLike]]] = None,
    min: Optional[DateLike] = None,
    max: Optional[DateLike] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_date_picker` or :func:`carbon_date_range_picker`
    from the server: its date, or (start, end) for a range (``""`` or an
    empty list to clear it), and its limits."""
    message: dict[str, Any] = {}
    if value is not None:
        values = [value] if isinstance(value, (str, datetime.date)) else list(value)
        values = [v for v in values if v not in (None, "")]
        if not values:
            message["value"] = ""
        elif len(values) > 2:
            raise ValueError("`value` must be one date, or two for a range.")
        else:
            dates = [_iso_date(v, "value") for v in values]
            if len(dates) == 2 and dates[0] > dates[1]:  # type: ignore[operator]
                raise ValueError("A range `value` must be in order: start, then end.")
            message["value"] = "/".join(dates)  # type: ignore[arg-type]
    if min is not None:
        message["minDate"] = _iso_date(min, "min")
    if max is not None:
        message["maxDate"] = _iso_date(max, "max")
    require_active_session(session).send_input_message(id, message)
