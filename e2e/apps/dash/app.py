"""The Dash app for the shared browser tests (e2e/tests/).

The R Shiny app (e2e/apps/r/app.R) has the same inputs, ids and behaviour:
see e2e/README.md for the contract both follow.

Run from py-dash/ (so its environment is used), e.g.
    uv run python ../e2e/apps/dash/app.py 8902
"""

import json
import logging
import sys

from dash import Dash, Input, Output, html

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
                dc.Button("Update", id="update"),
            ],
            style={"display": "grid", "gap": "1.5rem", "maxWidth": "24rem"},
        ),
        html.Pre(id="values"),
    ],
    title="carbonite e2e (Dash)",
)

INPUTS = ["text", "number", "toggle", "select", "dropdown", "combo", "multi", "checks", "radio"]


@app.callback(
    Output("values", "children"),
    *(Input(name, "value") for name in INPUTS),
    Input("tabs", "value"),
    Input("sel_tag", "selected"),
    Input("dis_tag", "dismissed"),
    Input("op_tag", "n_clicks"),
    Input("tile", "expanded"),
    Input("acc_item", "open"),
    Input("update", "n_clicks"),
)
def show_values(
    text, number, toggle, select, dropdown, combo, multi, checks, radio, tabs, sel_tag, dis_tag, op_tag, tile, acc_item, clicks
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
    Input("update", "n_clicks"),
    prevent_initial_call=True,
)
def update(_):
    return "Set", 6, True, "c,d", "b", "b", MORE_CHOICES, ["a", "c,d"], ["b"], MORE_CHOICES, "e", "data", True, True, True


if __name__ == "__main__":
    app.run(port=int(sys.argv[1]) if len(sys.argv) > 1 else 8902)
