"""The choice inputs (select, checkbox and radio groups, dropdown, combo box,
multi-select) and the other basic inputs (number, toggle, text area,
password), with their update functions. Their Shiny bindings are the R
package's (srcjs/bindings/), so the markup and update messages are the same."""

from __future__ import annotations

from typing import Any, Literal, Mapping, Optional, Sequence

from htmltools import Tag, TagChild
from shiny.module import resolve_id
from shiny.session import Session, require_active_session

from ._choices import Choices, as_strings, choice_items, choices_message, sub_id, value_indices, values_json
from ._inputs import INPUT_SIZES, update_carbon_text_input
from ._utils import build_carbon_tag, check_bool, check_choice, drop_none

# ----------------------------------------------------------------- select


def _select_items(choices: Choices, selected: object) -> tuple[list[Tag], list[str]]:
    """`cds-select-item`s, with `cds-select-item-group`s for grouped choices
    (a dict entry whose value is a dict). Valued by index across the groups."""
    chosen = as_strings(selected)[:1]
    if not isinstance(choices, Mapping) or not any(isinstance(item, Mapping) for item in choices.values()):
        return choice_items(choices, "cds-select-item", selected=chosen)

    items: list[Tag] = []
    values: list[str] = []
    for key, item in choices.items():
        if isinstance(item, Mapping):
            group, group_values = choice_items(item, "cds-select-item", selected=chosen, start=len(values))
            items.append(Tag("cds-select-item-group", {"label": str(key)}, *group))
            values += group_values
        else:
            one, one_values = choice_items([(str(key), item)], "cds-select-item", selected=chosen, start=len(values))
            items += one
            values += one_values
    return items, values


def _first_value(choices: Choices) -> str | None:
    if isinstance(choices, Mapping):
        for key, item in choices.items():
            if isinstance(item, Mapping):
                return next((str(value) for value in item), None)
            return str(key)
        return None
    return next((str(value) for value in choices), None)


def carbon_select(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[str] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A Carbon select: a native drop-down. Its input is the chosen value (a
    string), or ``""`` while its placeholder shows.

    Parameters
    ----------
    id
        The input's id.
    label
        The label above it.
    choices
        A list of values, or a dict of {value: label}; a dict entry whose
        value is a dict, {heading: {value: label}}, is a group under a heading.
    selected
        The chosen value. Defaults to the first choice, unless there's a
        placeholder.
    size
        Its height.
    placeholder
        Text shown while nothing is chosen.
    helper_text
        Text under it.
    """
    check_choice(size, "size", INPUT_SIZES)
    # Like shiny.ui.input_select(), start on the first choice, unless there's
    # a placeholder to show instead
    if selected is None and placeholder is None:
        selected = _first_value(choices)
    items, values = _select_items(choices, selected)
    value = value_indices(values, as_strings(selected)[:1])
    return build_carbon_tag(
        "cds-select",
        *items,
        attrs={
            "id": resolve_id(id),
            "data-values": values_json(values),
            # The chosen item's index
            "value": value[0] if value else None,
            "size": size,
            "placeholder": placeholder,
            "helper-text": helper_text,
            "label-text": label,
            **attrs,
        },
    )


def update_carbon_select(
    id: str,
    label: Optional[str] = None,
    selected: Optional[str] = None,
    choices: Optional[Choices] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_select` from the server: its chosen value, its
    choices (keeping the chosen value if it's still one), or its texts."""
    _send_choice_update(id, "labelText", label, choices, selected, helper_text, session)


def _send_choice_update(id, label_key, label, choices, selected, helper_text, session, placeholder=None, as_list=False):
    session = require_active_session(session)
    # As given: a single value stays one, as R sends it
    value = None if selected is None else (as_strings(selected) if as_list and not isinstance(selected, str) else selected)
    session.send_input_message(
        id,
        drop_none(
            {
                label_key: label,
                "value": value,
                "choices": choices_message(choices) if choices is not None else None,
                "helperText": helper_text,
                "label": placeholder,
            }
        ),
    )


# ---------------------------------------------------- checkbox and radio


def carbon_checkbox_group(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[Sequence[str]] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A group of Carbon checkboxes. Its input is the checked values, as
    strings (empty when none is checked)."""
    resolved = resolve_id(id)
    chosen = as_strings(selected)
    # Valued by index; `checked`, not `selected`
    items, values = choice_items(
        choices,
        "cds-checkbox",
        label="label-text",
        attrs=lambda value: {"id": sub_id(resolved, value), "checked": value in chosen},
    )
    return build_carbon_tag(
        "cds-checkbox-group",
        *items,
        attrs={"id": resolved, "data-values": values_json(values), "legend-text": label, "helper-text": helper_text, **attrs},
    )


def update_carbon_checkbox_group(
    id: str,
    label: Optional[str] = None,
    choices: Optional[Choices] = None,
    selected: Optional[str | Sequence[str]] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_checkbox_group` from the server."""
    _send_choice_update(id, "legendText", label, choices, selected, helper_text, session)


def carbon_radio_group(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[str] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A group of Carbon radio buttons. Its input is the chosen value, or
    None."""
    resolved = resolve_id(id)
    chosen = as_strings(selected)[:1]
    items, values = choice_items(
        choices,
        "cds-radio-button",
        label="label-text",
        attrs=lambda value: {"id": sub_id(resolved, value), "name": resolved, "checked": value in chosen},
    )
    return build_carbon_tag(
        "cds-radio-button-group",
        *items,
        attrs={
            "id": resolved,
            "data-values": values_json(values),
            "name": resolved,
            "legend-text": label,
            "helper-text": helper_text,
            **attrs,
        },
    )


def update_carbon_radio_group(
    id: str,
    label: Optional[str] = None,
    choices: Optional[Choices] = None,
    selected: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_radio_group` from the server."""
    _send_choice_update(id, "legendText", label, choices, selected, helper_text, session)


# -------------------------------------------------------------- list boxes


def _list_box_items(id: str, tag_name: str, choices: Choices, selected: object) -> tuple[list[Tag], list[str]]:
    return choice_items(choices, f"{tag_name}-item", selected=selected, attrs=lambda value: {"id": sub_id(id, value)})


def carbon_dropdown(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[str] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A Carbon dropdown. Its input is the chosen value, or ``""`` while its
    placeholder shows."""
    check_choice(size, "size", INPUT_SIZES)
    resolved = resolve_id(id)
    items, values = _list_box_items(resolved, "cds-dropdown", choices, as_strings(selected)[:1])
    return build_carbon_tag(
        "cds-dropdown",
        *items,
        attrs={
            "id": resolved,
            "data-values": values_json(values),
            "title-text": label,
            "label": placeholder,
            "size": size,
            "helper-text": helper_text,
            **attrs,
        },
    )


def carbon_combobox(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[str] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A Carbon combo box: a dropdown the user can type in to filter its
    choices. Its input is the chosen value, or ``""``."""
    check_choice(size, "size", INPUT_SIZES)
    resolved = resolve_id(id)
    chosen = as_strings(selected)[:1]
    items, values = _list_box_items(resolved, "cds-combo-box", choices, chosen)
    value = value_indices(values, chosen)
    return build_carbon_tag(
        "cds-combo-box",
        *items,
        attrs={
            "id": resolved,
            "data-values": values_json(values),
            "title-text": label,
            "label": placeholder,
            # The combo box's value comes from this attribute: the item's index
            "value": value[0] if value else None,
            "size": size,
            "helper-text": helper_text,
            # Hide the choices that don't match the text
            "should-filter-item": True,
            **attrs,
        },
    )


def carbon_multiselect(
    id: str,
    label: TagChild = None,
    choices: Choices = (),
    selected: Optional[Sequence[str]] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    sort_choices: bool = False,
    **attrs: Any,
) -> Tag:
    """A Carbon multi-select. Its input is the chosen values, as strings, or
    None when none is chosen."""
    check_choice(size, "size", INPUT_SIZES)
    resolved = resolve_id(id)
    chosen = as_strings(selected)
    items, values = _list_box_items(resolved, "cds-multi-select", choices, chosen)
    value = value_indices(values, chosen)
    return build_carbon_tag(
        "cds-multi-select",
        *items,
        attrs={
            "id": resolved,
            "data-values": values_json(values),
            "title-text": label,
            "label": placeholder,
            # The chosen items' indices, comma-separated, as Carbon keeps them
            "value": ",".join(value) if value else None,
            "size": size,
            "helper-text": helper_text,
            # An attribute, so Carbon doesn't reorder items on first render
            "selection-feedback": None if sort_choices else "fixed",
            **attrs,
        },
    )


def _single(selected: object) -> object:
    if selected is not None and not isinstance(selected, (str, int, float)):
        raise ValueError("`selected` must be a single value.")
    return selected


def update_carbon_dropdown(
    id: str,
    label: Optional[str] = None,
    selected: Optional[str] = None,
    choices: Optional[Choices] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_dropdown` from the server."""
    _send_choice_update(id, "titleText", label, choices, _single(selected), helper_text, session, placeholder)


def update_carbon_combobox(
    id: str,
    label: Optional[str] = None,
    selected: Optional[str] = None,
    choices: Optional[Choices] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_combobox` from the server."""
    _send_choice_update(id, "titleText", label, choices, _single(selected), helper_text, session, placeholder)


def update_carbon_multiselect(
    id: str,
    label: Optional[str] = None,
    selected: Optional[str | Sequence[str]] = None,
    choices: Optional[Choices] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_multiselect` from the server."""
    # The values themselves: the JS finds their items
    _send_choice_update(id, "titleText", label, choices, selected, helper_text, session, placeholder, as_list=True)


# ------------------------------------------------------------ other inputs


def _number(value: object) -> object:
    """A number as R writes it in an attribute: 2, not 2.0."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value


def carbon_number_input(
    id: str,
    label: TagChild = None,
    value: Optional[float] = None,
    min: float = -100,
    max: float = 100,
    step: float = 1,
    size: Literal["md", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    **attrs: Any,
) -> Tag:
    """A Carbon number input, with step buttons. Its input is the number, or
    None while it's empty."""
    check_choice(size, "size", ("md", "sm", "lg"))
    return build_carbon_tag(
        "cds-number-input",
        attrs={
            "id": resolve_id(id),
            "label": label,
            "value": _number(value),
            "min": _number(min),
            "max": _number(max),
            "step": _number(step),
            "size": size,
            "placeholder": placeholder,
            "helper-text": helper_text,
            **attrs,
        },
    )


def update_carbon_number_input(
    id: str,
    value: Optional[float] = None,
    label: Optional[str] = None,
    min: Optional[float] = None,
    max: Optional[float] = None,
    step: Optional[float] = None,
    size: Optional[str] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_number_input` from the server."""
    session = require_active_session(session)
    session.send_input_message(
        id,
        drop_none(
            {
                "value": value,
                "label": label,
                "min": min,
                "max": max,
                "step": step,
                "size": size,
                "placeholder": placeholder,
                "helperText": helper_text,
            }
        ),
    )


def carbon_toggle(
    id: str,
    label: TagChild = None,
    value: bool = False,
    on_label: str = "On",
    off_label: str = "Off",
    size: Literal["md", "sm"] = "md",
    **attrs: Any,
) -> Tag:
    """A Carbon toggle (switch). Its input is True or False."""
    check_choice(size, "size", ("md", "sm"))
    check_bool(value, "value")
    return build_carbon_tag(
        "cds-toggle",
        attrs={
            "id": resolve_id(id),
            "label-text": label,
            "toggled": value,
            "label-a": on_label,
            "label-b": off_label,
            # Carbon's default (medium) size is no size attribute
            "size": "sm" if size == "sm" else None,
            **attrs,
        },
    )


def update_carbon_toggle(
    id: str,
    value: Optional[bool] = None,
    label: Optional[str] = None,
    on_label: Optional[str] = None,
    off_label: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_toggle` from the server."""
    if value is not None:
        check_bool(value, "value")
    session = require_active_session(session)
    session.send_input_message(id, drop_none({"toggled": value, "labelText": label, "labelA": on_label, "labelB": off_label}))


def carbon_textarea(
    id: str,
    label: TagChild = None,
    value: Optional[str] = None,
    rows: int = 4,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    max_count: Optional[int] = None,
    count_by: Literal["character", "word"] = "character",
    **attrs: Any,
) -> Tag:
    """A Carbon text area: multi-line text. Its input is the text, updated as
    the user types. With ``max_count``, it shows a counter of characters or
    words (``count_by``), and stops the user at the limit."""
    check_choice(count_by, "count_by", ("character", "word"))
    if not isinstance(rows, int) or isinstance(rows, bool) or rows < 1:
        raise ValueError("`rows` must be a whole number of at least 1.")
    if max_count is not None and (not isinstance(max_count, int) or isinstance(max_count, bool) or max_count < 1):
        raise ValueError("`max_count` must be a whole number of at least 1, or None.")
    return build_carbon_tag(
        "cds-textarea",
        attrs={
            "id": resolve_id(id),
            "label": label,
            "rows": rows,
            "placeholder": placeholder,
            "helper-text": helper_text,
            "enable-counter": max_count is not None,
            "max-count": max_count,
            "counter-mode": count_by if max_count is not None else None,
            "value": value,
            **attrs,
        },
    )


def update_carbon_textarea(
    id: str,
    value: Optional[str] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_textarea` from the server."""
    # The same element properties and binding as a text input
    update_carbon_text_input(id, value=value, placeholder=placeholder, helper_text=helper_text, session=session)


def carbon_password_input(
    id: str,
    label: TagChild = None,
    value: Optional[str] = None,
    size: Literal["md", "xs", "sm", "lg"] = "md",
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    show_password_label: str = "Show password",
    hide_password_label: str = "Hide password",
    autocomplete: str = "current-password",
    **attrs: Any,
) -> Tag:
    """A Carbon password input: its text hidden, with a button to show it. Its
    input is the text, updated as the user types."""
    check_choice(size, "size", INPUT_SIZES)
    return build_carbon_tag(
        "cds-password-input",
        attrs={
            "id": resolve_id(id),
            "label": label,
            "value": value,
            "size": size,
            "placeholder": placeholder,
            "helper-text": helper_text,
            "show-password-label": show_password_label,
            "hide-password-label": hide_password_label,
            "autocomplete": autocomplete,
            **attrs,
        },
    )


def update_carbon_password_input(
    id: str,
    value: Optional[str] = None,
    placeholder: Optional[str] = None,
    helper_text: Optional[str] = None,
    session: Optional[Session] = None,
) -> None:
    """Change a :func:`carbon_password_input` from the server."""
    update_carbon_text_input(id, value=value, placeholder=placeholder, helper_text=helper_text, session=session)
