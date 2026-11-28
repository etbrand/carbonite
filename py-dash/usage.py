"""A small Dash app using dash_carbonite: run `uv run python usage.py`."""

from dash import Dash, Input, Output, State, callback, html

import dash_carbonite as dc

app = Dash(__name__)

app.layout = html.Div(
    [
        html.H1("dash-carbonite"),
        dc.TextInput(
            id="name",
            label="Name",
            placeholder="Ada Lovelace",
            helper_text="Greeted as you type",
        ),
        html.P(id="greeting"),
        html.Div(
            [
                dc.Button("Count", id="count"),
                dc.Button("Clear name", id="clear", kind="secondary"),
            ],
            style={"display": "flex", "gap": "1rem"},
        ),
        html.P(id="clicks"),
    ],
    style={"padding": "2rem", "maxWidth": "30rem"},
)


@callback(Output("greeting", "children"), Input("name", "value"))
def greet(name):
    return f"Hello, {name}!" if name else "Type a name above."


@callback(Output("clicks", "children"), Input("count", "n_clicks"))
def show_clicks(n_clicks):
    return f"Clicked {n_clicks} times."


@callback(Output("name", "value"), Input("clear", "n_clicks"), State("name", "value"), prevent_initial_call=True)
def clear_name(_, name):
    return ""


if __name__ == "__main__":
    app.run(debug=True)
