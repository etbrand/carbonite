"""The Dash table app for the shared browser tests (e2e/tests/table.spec.mjs).

The R Shiny app (e2e/apps/r/table.R) has the same table and behaviour: see
e2e/README.md for the contract both follow.

Run from py-dash/ (so its environment is used), e.g.
    uv run python ../e2e/apps/dash/table.py 8908
"""

import json
import logging
import sys

from dash import Dash, Input, Output, State, html

import dash_carbonite as dc

logging.getLogger("werkzeug").setLevel(logging.ERROR)

NAMES = ["Ann", "Bob", "Cy", "Dee", "Eve", "Fay", "Gus", "Hal", "Ivy", "Jon", "Kim", "Lou"]
# Ages as numbers, so sorting by text would be visibly wrong ("110" < "9")
AGES = [34, 9, 110, 27, 45, 10, 62, 19, 88, 23, 51, 70]
TEAMS = ["Red", "Blue", "Red", "Green", "Blue", "Green", "Red", "Blue", "Green", "Red", "Blue", "Green"]
PEOPLE = [{"name": n, "age": a, "team": t} for n, a, t in zip(NAMES, AGES, TEAMS)]

app = Dash(__name__, title="carbonite e2e table (Dash)")

app.layout = dc.Page(
    [
        dc.DataTable(
            id="people",
            data=PEOPLE,
            columns=[
                {"id": "name", "name": "Name"},
                {"id": "age", "name": "Age"},
                {"id": "team", "name": "Team", "action": True, "action_label": "Open team"},
            ],
            sortable=True,
            selection="multiple",
            row_key="name",
            search=True,
            batch_actions=dc.Button("Delete", id="delete"),
            page_size=5,
            page_sizes=[5, 10],
            # Details for only some rows
            row_details={"Ann": "Ann's notes", "Cy": "Cy's notes"},
        ),
        dc.Button("Select Ann and Cy", id="select_two", kind="secondary"),
        html.Pre(id="values"),
    ],
    title="carbonite e2e table (Dash)",
)


@app.callback(
    Output("values", "children"),
    Input("people", "selected"),
    Input("people", "page_size"),
    Input("people", "n_cell_clicks"),
    Input("delete", "n_clicks"),
    State("people", "cell_clicked"),
)
def show_values(selected, page_size, cell_count, deletes, cell):
    return json.dumps(
        {
            "selected": selected or [],
            "page_size": page_size,
            "cell": {"key": cell["row"], "column": cell["column"]} if cell else None,
            "cell_count": cell_count or 0,
            "deletes": deletes or 0,
        }
    )


@app.callback(Output("people", "selected"), Input("select_two", "n_clicks"), prevent_initial_call=True)
def select_two(_):
    return ["Ann", "Cy"]


if __name__ == "__main__":
    app.run(port=int(sys.argv[1]) if len(sys.argv) > 1 else 8908)
