"""The Shiny for Python inputs app for the shared browser tests (e2e/tests/).

The R app (e2e/apps/r/app.R) has the same inputs, ids and behaviour, with the
same functions: see e2e/README.md for the contract all the apps follow.

Run from py-shiny/ (so its environment is used), e.g.
    uv run shiny run ../e2e/apps/py-shiny/app.py --port 8911
"""

import datetime
import json
from pathlib import Path

from htmltools import TagList, tags
from shiny import App, reactive, render, ui

import shiny_carbonite as sc

CHOICES = {"a": "Alpha", "b": "Beta", "c,d": "Gamma, Delta"}
MORE_CHOICES = {**CHOICES, "e": "Epsilon"}

app_ui = sc.carbon_page(
    sc.carbon_panel(
        "inputs",
        tags.div(
            sc.carbon_text_input("text", "Text"),
            sc.carbon_number_input("number", "Number", min=0, max=10, step=2),
            sc.carbon_toggle("toggle", "Toggle"),
            sc.carbon_select("select", "Select", choices=CHOICES, placeholder="Choose"),
            sc.carbon_dropdown("dropdown", "Dropdown", choices=CHOICES, placeholder="Choose"),
            sc.carbon_combobox("combo", "Combo box", choices=CHOICES, placeholder="Choose"),
            sc.carbon_multiselect("multi", "Multi-select", choices=CHOICES, placeholder="Choose"),
            sc.carbon_select("region", "Region", choices=CHOICES, hide_label=True),
            sc.carbon_checkbox_group("checks", "Checkboxes", choices=CHOICES),
            sc.carbon_radio_group("radio", "Radio buttons", choices=CHOICES),
            sc.carbon_tabs(
                "tabs",
                sc.carbon_tab("overview", "Overview", tags.p("Overview panel")),
                sc.carbon_tab("data", "Data", tags.p("Data panel")),
                sc.carbon_tab("admin", "Admin", tags.p("Admin panel"), disabled=True),
            ),
            tags.div(
                sc.carbon_selectable_tag("sel_tag", "Pinned"),
                sc.carbon_dismissible_tag("dis_tag", "Filter"),
                sc.carbon_operational_tag("op_tag", "Open"),
            ),
            sc.carbon_expandable_tile(tags.p("Tile summary"), tags.p("Tile details"), id="tile"),
            sc.carbon_accordion(sc.carbon_accordion_item("Details", tags.p("Accordion body"), id="acc_item")),
            sc.carbon_slider("slider", "Slider", min=0, max=10, value=5),
            sc.carbon_slider("range", "Range", min=0, max=100, value=(20, 80)),
            sc.carbon_time_picker("time", "Time"),
            sc.carbon_date_picker("date", "Date"),
            sc.carbon_date_range_picker("dates"),
            sc.carbon_content_switcher(
                "switcher",
                sc.carbon_switch("chart", "Chart", tags.p("Chart panel")),
                sc.carbon_switch("table", "Table", tags.p("Table panel")),
                sc.carbon_switch("map", "Map", tags.p("Map panel"), disabled=True),
            ),
            tags.div(
                sc.carbon_menu_button(
                    "menu",
                    "Actions",
                    sc.carbon_menu_item("edit", "Edit"),
                    sc.carbon_menu_item("locked", "Locked", disabled=True),
                    sc.carbon_submenu("Export as", sc.carbon_menu_item("csv", "CSV")),
                    kind="tertiary",
                ),
                sc.carbon_overflow_menu(
                    "overflow",
                    sc.carbon_menu_item("rename", "Rename"),
                    sc.carbon_menu_item("delete", "Delete", danger=True),
                ),
                style="display: flex; gap: 1rem; align-items: center;",
            ),
            sc.carbon_file_uploader("upload", "Upload", accept=".csv"),
            sc.carbon_progress_bar("progress", "Progress", value=30),
            sc.carbon_progress_indicator("steps", "Account", "Details", "Review", clickable=True),
            sc.carbon_popover(sc.carbon_button("help", "Help", kind="ghost"), tags.p("Popover body"), id="popover"),
            tags.div(
                sc.carbon_button("open_modal", "Open modal", kind="secondary"),
                sc.carbon_button("notify", "Notify", kind="secondary"),
                style="display: flex; gap: 1rem;",
            ),
            sc.carbon_structured_list(
                {"name": ["Ann", "Bob", "Cy"], "role": ["Admin", "Editor", "Viewer"]},
                id="people",
                selection="single",
                row_key="name",
            ),
            sc.carbon_button("update", "Update"),
            style="display: grid; gap: 1.5rem; max-width: 24rem;",
        ),
        ui.output_text("values", container=tags.pre),
    ),
    title="carbonite e2e (Shiny for Python)",
)


def server(input, output, session):
    def get(name):
        """An input's value, or None before the browser has sent it."""
        return input[name]() if name in input else None

    # The menus' inputs are events: count the choices
    menu_count = reactive.value(0)
    overflow_count = reactive.value(0)

    @reactive.effect
    @reactive.event(input.menu)
    def _():
        menu_count.set(menu_count.get() + 1)

    @reactive.effect
    @reactive.event(input.overflow)
    def _():
        overflow_count.set(overflow_count.get() + 1)

    # "Nothing chosen" as the contract has it: null for one value, [] for
    # several, "" for text
    def one(value):
        return None if value in (None, "") else value

    def day(value):
        return value.isoformat() if isinstance(value, datetime.date) else None

    @render.text
    def values():
        upload = get("upload")
        dates = get("dates") or (None, None)
        return json.dumps(
            {
                "text": get("text") or "",
                "number": get("number"),
                "toggle": bool(get("toggle")),
                "select": one(get("select")),
                "dropdown": one(get("dropdown")),
                "combo": one(get("combo")),
                "multi": list(get("multi") or []),
                "checks": list(get("checks") or []),
                "radio": one(get("radio")),
                "tabs": one(get("tabs")),
                "sel_tag": bool(get("sel_tag")),
                "dis_tag": bool(get("dis_tag")),
                "op_tag": get("op_tag") or 0,
                "tile": bool(get("tile")),
                "acc_item": bool(get("acc_item")),
                "slider": get("slider"),
                "range": list(get("range")) if get("range") is not None else None,
                "time": get("time"),
                "date": day(get("date")),
                "dates": [day(d) for d in dates],
                "menu": get("menu"),
                "menu_count": menu_count.get(),
                "overflow": get("overflow"),
                "overflow_count": overflow_count.get(),
                "steps": get("steps"),
                "people": get("people"),
                "popover": bool(get("popover")),
                "modal_ok": get("modal_ok") or 0,
                "upload": upload[0]["name"] if upload else None,
                "upload_text": Path(upload[0]["datapath"]).read_text().rstrip("\n") if upload else None,
                "switcher": one(get("switcher")),
                "clicks": get("update") or 0,
            }
        )

    # The modal and the toast
    @reactive.effect
    @reactive.event(input.open_modal)
    def _():
        sc.show_carbon_modal(
            sc.carbon_modal(
                tags.p("Modal body"),
                title="Confirm",
                footer=TagList(sc.carbon_modal_close_button(), sc.carbon_button("modal_ok", "OK")),
            )
        )

    @reactive.effect
    @reactive.event(input.modal_ok)
    def _():
        sc.remove_carbon_modal()

    @reactive.effect
    @reactive.event(input.notify)
    def _():
        sc.show_carbon_notification("Saved", subtitle="Toast body", kind="success", duration=None)

    # The contract's "update": new values everywhere, and a new choice for
    # the multi-select and radio buttons
    @reactive.effect
    @reactive.event(input.update)
    def _():
        sc.update_carbon_text_input("text", value="Set")
        sc.update_carbon_number_input("number", value=6)
        sc.update_carbon_toggle("toggle", value=True)
        sc.update_carbon_select("select", selected="c,d")
        sc.update_carbon_dropdown("dropdown", selected="b")
        sc.update_carbon_combobox("combo", selected="b")
        sc.update_carbon_multiselect("multi", choices=MORE_CHOICES, selected=["a", "c,d"])
        sc.update_carbon_checkbox_group("checks", selected="b")
        sc.update_carbon_radio_group("radio", choices=MORE_CHOICES, selected="e")
        sc.update_carbon_tabs("tabs", selected="data")
        sc.update_carbon_tag("sel_tag", selected=True)
        sc.update_carbon_expandable_tile("tile", expanded=True)
        sc.update_carbon_accordion_item("acc_item", open=True)
        sc.update_carbon_slider("slider", value=8)
        sc.update_carbon_slider("range", value=(10, 30))
        sc.update_carbon_time_picker("time", value="14:05")
        sc.update_carbon_date_picker("date", value="2026-06-15")
        sc.update_carbon_date_picker("dates", value=("2026-07-01", "2026-07-10"))
        sc.update_carbon_content_switcher("switcher", selected="table")
        sc.update_carbon_progress_bar("progress", value=80)
        sc.update_carbon_progress_indicator("steps", current=3)
        sc.update_carbon_structured_list("people", selected="Cy")


app = App(app_ui, server)
