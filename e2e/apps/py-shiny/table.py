"""The Shiny for Python table app for the shared browser tests
(e2e/tests/table.spec.mjs). The R app (e2e/apps/r/table.R) has the same
table and behaviour, with the same functions: see e2e/README.md.

Run from py-shiny/ (so its environment is used), e.g.
    uv run shiny run ../e2e/apps/py-shiny/table.py --port 8912
"""

import json

from shiny import App, reactive, render, ui

import shiny_carbonite as sc

# Ages as numbers, so sorting by text would be visibly wrong ("110" < "9");
# details for only some rows
PEOPLE = {
    "name": ["Ann", "Bob", "Cy", "Dee", "Eve", "Fay", "Gus", "Hal", "Ivy", "Jon", "Kim", "Lou"],
    "age": [34, 9, 110, 27, 45, 10, 62, 19, 88, 23, 51, 70],
    "team": ["Red", "Blue", "Red", "Green", "Blue", "Green", "Red", "Blue", "Green", "Red", "Blue", "Green"],
}
NOTES = ["Ann's notes", None, "Cy's notes"] + [None] * 9

app_ui = sc.carbon_page(
    sc.carbon_panel(
        "table",
        sc.carbon_table_output("people"),
        sc.carbon_button("select_two", "Select Ann and Cy", kind="secondary"),
        ui.output_text("values", container=ui.tags.pre),
    ),
    title="carbonite e2e table (Shiny for Python)",
)


def server(input, output, session):
    def get(name):
        """An input's value, or None before the browser has sent it."""
        return input[name]() if name in input else None

    @sc.render_carbon_table
    def people():
        return sc.carbon_table(
            PEOPLE,
            columns={
                "name": "Name",
                "age": "Age",
                "team": sc.carbon_table_column("Team", action=True, action_label="Open team"),
            },
            sortable=True,
            selection="multiple",
            row_key="name",
            toolbar=sc.carbon_table_toolbar(search=True, batch_actions=[sc.carbon_button("delete", "Delete")]),
            page_size=5,
            page_sizes=[5, 10],
            row_details=NOTES,
        )

    # Clicked cells are events: count them
    cell_count = reactive.value(0)

    @reactive.effect
    @reactive.event(input.people_cell_click)
    def _():
        cell_count.set(cell_count.get() + 1)

    @render.text
    def values():
        cell = get("people_cell_click")
        return json.dumps(
            {
                "selected": list(get("people_selected") or []),
                "page_size": get("people_page_size"),
                "cell": {"key": cell["key"], "column": cell["column"]} if cell else None,
                "cell_count": cell_count.get(),
                "deletes": get("delete") or 0,
            }
        )

    @reactive.effect
    @reactive.event(input.select_two)
    def _():
        sc.update_carbon_table_selection("people", selected=["Ann", "Cy"])


app = App(app_ui, server)
