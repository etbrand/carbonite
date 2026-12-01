"""The Dash app for the shared browser tests (e2e/tests/).

The R Shiny app (e2e/apps/r/app.R) has the same inputs, ids and behaviour:
see e2e/README.md for the contract both follow.

Run from py-dash/ (so its environment is used), e.g.
    uv run python ../e2e/apps/dash/app.py 8902
"""

import base64
import json
import logging
import sys

from dash import Dash, Input, Output, State, ctx, html

import dash_carbonite as dc

# Requests only clutter the test output; errors still show
logging.getLogger("werkzeug").setLevel(logging.ERROR)

CHOICES = [
    {"label": "Alpha", "value": "a"},
    {"label": "Beta", "value": "b"},
    {"label": "Gamma, Delta", "value": "c,d"},
]
MORE_CHOICES = [*CHOICES, {"label": "Epsilon", "value": "e"}]

app = Dash(__name__, title="carbonite e2e (Dash)")

app.layout = dc.Page(
    [
        html.Div(
            [
                dc.TextInput(id="text", label="Text"),
                dc.NumberInput(id="number", label="Number", min=0, max=10, step=2),
                dc.Toggle(id="toggle", label="Toggle"),
                dc.Select(id="select", label="Select", options=CHOICES, placeholder="Choose"),
                dc.Dropdown(id="dropdown", label="Dropdown", options=CHOICES, placeholder="Choose"),
                dc.ComboBox(id="combo", label="Combo box", options=CHOICES, placeholder="Choose"),
                dc.MultiSelect(id="multi", label="Multi-select", options=CHOICES, placeholder="Choose"),
                dc.Select(id="region", label="Region", options=CHOICES, hide_label=True),
                dc.CheckboxGroup(id="checks", label="Checkboxes", options=CHOICES),
                dc.RadioGroup(id="radio", label="Radio buttons", options=CHOICES),
                dc.Tabs(
                    id="tabs",
                    tabs=[
                        {"label": "Overview", "value": "overview"},
                        {"label": "Data", "value": "data"},
                        {"label": "Admin", "value": "admin", "disabled": True},
                    ],
                    children=[html.P("Overview panel"), html.P("Data panel"), html.P("Admin panel")],
                ),
                html.Div(
                    [
                        dc.SelectableTag(id="sel_tag", label="Pinned"),
                        dc.DismissibleTag(id="dis_tag", label="Filter"),
                        dc.OperationalTag(id="op_tag", label="Open"),
                    ]
                ),
                dc.ExpandableTile(id="tile", summary=html.P("Tile summary"), children=html.P("Tile details")),
                dc.Accordion(dc.AccordionItem(id="acc_item", title="Details", children=html.P("Accordion body"))),
                dc.Slider(id="slider", label="Slider", min=0, max=10, value=5),
                dc.Slider(id="range", label="Range", min=0, max=100, value=[20, 80]),
                dc.TimePicker(id="time", label="Time"),
                dc.DatePicker(id="date", label="Date"),
                dc.DateRangePicker(id="dates"),
                dc.ContentSwitcher(
                    id="switcher",
                    options=[
                        {"label": "Chart", "value": "chart"},
                        {"label": "Table", "value": "table"},
                        {"label": "Map", "value": "map", "disabled": True},
                    ],
                    children=[html.P("Chart panel"), html.P("Table panel"), html.P("Map panel")],
                ),
                html.Div(
                    [
                        dc.MenuButton(
                            id="menu",
                            label="Actions",
                            kind="tertiary",
                            items=[
                                {"label": "Edit", "value": "edit"},
                                {"label": "Locked", "value": "locked", "disabled": True},
                                {"label": "Export as", "items": [{"label": "CSV", "value": "csv"}]},
                            ],
                        ),
                        dc.OverflowMenu(
                            id="overflow",
                            items=[
                                {"label": "Rename", "value": "rename"},
                                {"label": "Delete", "value": "delete", "danger": True},
                            ],
                        ),
                    ],
                    style={"display": "flex", "gap": "1rem", "alignItems": "center"},
                ),
                dc.FileUploader(id="upload", label="Upload", accept=".csv"),
                dc.ProgressBar(id="progress", label="Progress", value=30),
                dc.ProgressIndicator(id="steps", steps=["Account", "Details", "Review"], clickable=True),
                dc.Popover(id="popover", trigger=dc.Button("Help", id="help", kind="ghost"), children=html.P("Popover body")),
                html.Div(
                    [
                        dc.Button("Open modal", id="open_modal", kind="secondary"),
                        dc.Button("Notify", id="notify", kind="secondary"),
                    ],
                    style={"display": "flex", "gap": "1rem"},
                ),
                dc.Modal(
                    id="modal",
                    title="Confirm",
                    children=html.P("Modal body"),
                    footer=[dc.Button("Cancel", kind="secondary", close_modal=True), dc.Button("OK", id="modal_ok")],
                ),
                dc.Notifications(id="toasts"),
                dc.StructuredList(
                    id="people",
                    data=[
                        {"name": "Ann", "role": "Admin"},
                        {"name": "Bob", "role": "Editor"},
                        {"name": "Cy", "role": "Viewer"},
                    ],
                    selection="single",
                    row_key="name",
                ),
                dc.Button("Update", id="update"),
            ],
            style={"display": "grid", "gap": "1.5rem", "maxWidth": "24rem"},
        ),
        html.Pre(id="values"),
    ],
    title="carbonite e2e (Dash)",
)

INPUTS = ["text", "number", "toggle", "select", "dropdown", "combo", "multi", "checks", "radio"]
MORE_INPUTS = ["slider", "range", "time", "switcher"]


@app.callback(
    Output("values", "children"),
    *(Input(name, "value") for name in INPUTS),
    Input("tabs", "value"),
    Input("sel_tag", "selected"),
    Input("dis_tag", "dismissed"),
    Input("op_tag", "n_clicks"),
    Input("tile", "expanded"),
    Input("acc_item", "open"),
    *(Input(name, "value") for name in MORE_INPUTS),
    Input("date", "date"),
    Input("dates", "start_date"),
    Input("dates", "end_date"),
    Input("menu", "n_clicks"),
    Input("overflow", "n_clicks"),
    Input("upload", "contents"),
    Input("steps", "current"),
    Input("people", "selected"),
    Input("popover", "open"),
    Input("modal_ok", "n_clicks"),
    Input("update", "n_clicks"),
    State("upload", "filename"),
    State("menu", "value"),
    State("overflow", "value"),
)
def show_values(
    text,
    number,
    toggle,
    select,
    dropdown,
    combo,
    multi,
    checks,
    radio,
    tabs,
    sel_tag,
    dis_tag,
    op_tag,
    tile,
    acc_item,
    slider,
    range_,
    time,
    switcher,
    date,
    start_date,
    end_date,
    menu_count,
    overflow_count,
    upload_contents,
    steps,
    people,
    popover,
    modal_ok,
    clicks,
    upload,
    menu,
    overflow,
):
    # "Nothing chosen" as the contract has it: null for one value, [] for
    # several, "" for text (each package's own tests check its exact values)
    return json.dumps(
        {
            "text": text or "",
            "number": number,
            "toggle": bool(toggle),
            "select": select,
            "dropdown": dropdown,
            "combo": combo,
            "multi": multi or [],
            "checks": checks or [],
            "radio": radio,
            "tabs": tabs,
            "sel_tag": bool(sel_tag),
            "dis_tag": bool(dis_tag),
            "op_tag": op_tag or 0,
            "tile": bool(tile),
            "acc_item": bool(acc_item),
            "slider": slider,
            "range": range_,
            "time": time,
            "switcher": switcher,
            "date": date,
            "dates": [start_date, end_date],
            "menu": menu,
            "menu_count": menu_count or 0,
            "overflow": overflow,
            "overflow_count": overflow_count or 0,
            "steps": (steps or 0) + 1,
            "people": people,
            "popover": bool(popover),
            "modal_ok": modal_ok or 0,
            "upload": upload,
            "upload_text": base64.b64decode(upload_contents.split(",", 1)[1]).decode().rstrip("\n") if upload_contents else None,
            "clicks": clicks or 0,
        }
    )


# The contract's "update": new values everywhere, and a new choice for the
# multi-select and radio buttons
@app.callback(
    Output("text", "value"),
    Output("number", "value"),
    Output("toggle", "value"),
    Output("select", "value"),
    Output("dropdown", "value"),
    Output("combo", "value"),
    Output("multi", "options"),
    Output("multi", "value"),
    Output("checks", "value"),
    Output("radio", "options"),
    Output("radio", "value"),
    Output("tabs", "value"),
    Output("sel_tag", "selected"),
    Output("tile", "expanded"),
    Output("acc_item", "open"),
    Output("slider", "value"),
    Output("range", "value"),
    Output("time", "value"),
    Output("switcher", "value"),
    Output("progress", "value"),
    Output("steps", "current"),
    Output("people", "selected"),
    Output("date", "date"),
    Output("dates", "start_date"),
    Output("dates", "end_date"),
    Input("update", "n_clicks"),
    prevent_initial_call=True,
)
def update(_):
    return "Set", 6, True, "c,d", "b", "b", MORE_CHOICES, ["a", "c,d"], ["b"], MORE_CHOICES, "e", "data", True, True, True, 8, [10, 30], "14:05", "table", 80, 2, "Cy", "2026-06-15", "2026-07-01", "2026-07-10"


# The modal and the toast
@app.callback(Output("modal", "open"), Input("open_modal", "n_clicks"), Input("modal_ok", "n_clicks"), prevent_initial_call=True)
def toggle_modal(_, __):
    return ctx.triggered_id == "open_modal"


@app.callback(Output("toasts", "toast"), Input("notify", "n_clicks"), prevent_initial_call=True)
def notify(_):
    return dc.toast("Saved", subtitle="Toast body", kind="success", duration=None)


if __name__ == "__main__":
    app.run(port=int(sys.argv[1]) if len(sys.argv) > 1 else 8902)
