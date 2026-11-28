"""A small Dash Pages app using dash_carbonite: run `uv run python usage.py`."""

import dash
from dash import Dash, Input, Output, callback, html

import dash_carbonite as dc

# pages_folder="": the pages are registered below, in this file
app = Dash(__name__, title="Order desk", use_pages=True, pages_folder="")


def order_page():
    return [
        html.H1("New order", className="cds--type-heading-05", style={"marginBottom": "2rem"}),
        html.Div(
            [
                dc.TextInput(
                    id="name",
                    label="Customer",
                    placeholder="Ada Lovelace",
                    helper_text="Greeted as you type",
                ),
                dc.Select(
                    id="size",
                    label="Size",
                    options=[
                        {"label": "Any size", "value": "any"},
                        {"label": "Sizes", "options": ["S", "M", "L"]},
                        {"label": "XL (sold out)", "value": "XL", "disabled": True},
                    ],
                    value="any",
                ),
                dc.Select(id="quantity", label="Quantity", options=[1, 2, 3, 5, 10]),
                dc.ComboBox(
                    id="country",
                    label="Ship to",
                    options={"ca": "Canada", "fr": "France", "de": "Germany", "jp": "Japan", "gb": "United Kingdom", "us": "United States"},
                    helper_text="Type to filter",
                ),
                dc.Dropdown(
                    id="delivery",
                    label="Delivery",
                    options=[
                        {"label": "Standard (5–7 days)", "value": "standard"},
                        {"label": "Express (2 days)", "value": "express"},
                        {"label": "Overnight (unavailable)", "value": "overnight", "disabled": True},
                    ],
                    value="standard",
                ),
                dc.MultiSelect(id="extras", label="Extras", options=["Gift wrap", "Card", "Insurance"]),
                html.Div(
                    [
                        dc.Button("Place order", id="place"),
                        dc.Button("Clear", id="clear", kind="secondary"),
                    ],
                    style={"display": "flex", "gap": "1rem"},
                ),
            ],
            style={"display": "grid", "gap": "1.5rem", "maxWidth": "24rem"},
        ),
        html.P(id="summary", className="cds--type-body-02", style={"marginTop": "2rem"}),
    ]


def about_page():
    return [
        html.H1("About", className="cds--type-heading-05", style={"marginBottom": "1rem"}),
        html.P(
            "An example of dash-carbonite: Carbon's page, side navigation and inputs in a Dash Pages app.",
            className="cds--type-body-02",
        ),
    ]


dash.register_page("order", path="/", name="New order", order=0, layout=order_page, icon="shopping--cart")
dash.register_page("about", path="/about", name="About", order=1, layout=about_page, icon="information")

app.layout = dc.Page(
    dash.page_container,
    title="Order desk",
    logo=html.Img(src=app.get_asset_url("logo.svg"), alt="", height=20),
    header_content=dc.Select(
        id="store",
        options={"nyc": "New York", "sf": "San Francisco"},
        value="nyc",
        size="sm",
        style={"width": "min(12rem, 40vw)"},
    ),
    sidebar=dc.SideNav(dc.page_nav_items()),
    theme="g10",
)


@callback(
    Output("summary", "children"),
    Input("name", "value"),
    Input("size", "value"),
    Input("quantity", "value"),
    Input("country", "value"),
    Input("delivery", "value"),
    Input("extras", "value"),
    Input("place", "n_clicks"),
    Input("store", "value"),
)
def summarize(name, size, quantity, country, delivery, extras, n_clicks, store):
    parts = [f"{name or 'Someone'} wants {quantity or '?'} × size {size} from the {store} store."]
    parts.append(f"Ship {delivery} to {country or '?'}" + (f", with {', '.join(extras).lower()}." if extras else "."))
    if n_clicks:
        parts.append(f"Orders placed: {n_clicks}.")
    return " ".join(parts)


@callback(
    Output("name", "value"),
    Output("quantity", "value"),
    Output("country", "value"),
    Output("extras", "value"),
    Input("clear", "n_clicks"),
    prevent_initial_call=True,
)
def clear(_):
    return "", None, None, []


if __name__ == "__main__":
    app.run(debug=True)
