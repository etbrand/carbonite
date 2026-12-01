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
                dc.NumberInput(id="tip", label="Tip (%)", min=0, max=30, step=5, value=10),
                dc.TextArea(id="notes", label="Delivery notes", rows=3, max_count=200),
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


def account_page():
    return [
        html.H1("Account", className="cds--type-heading-05", style={"marginBottom": "2rem"}),
        html.Div(
            [
                dc.PasswordInput(id="password", label="New password", autocomplete="new-password"),
                dc.RadioGroup(
                    id="contact",
                    label="Contact me by",
                    options={"email": "Email", "sms": "Text message", "none": "Don't contact me"},
                    value="email",
                    orientation="horizontal",
                ),
                dc.CheckboxGroup(
                    id="topics",
                    label="Send me",
                    options=["Order updates", "Offers", "Newsletter"],
                    value=["Order updates"],
                ),
                dc.Toggle(id="compact", label="Compact layout", on_label="On", off_label="Off"),
            ],
            style={"display": "grid", "gap": "1.5rem", "maxWidth": "30rem"},
        ),
        html.P(id="account-summary", className="cds--type-body-02", style={"marginTop": "2rem"}),
    ]


def kpi(title, value, icon, change, tag_type):
    return dc.Column(
        dc.Tile(
            [
                html.Div(
                    [dc.Icon(icon=dc.icon(icon, size=20)), html.Span(title, className="cds--type-label-01")],
                    style={"display": "flex", "gap": "0.5rem", "alignItems": "center"},
                ),
                html.P(value, className="cds--type-heading-05", style={"margin": "0.75rem 0"}),
                dc.Tag(change, type=tag_type, size="sm"),
            ]
        ),
        width={"sm": 4, "md": 4, "lg": 4},
    )


def overview_page():
    return [
        html.H1("Overview", className="cds--type-heading-05", style={"marginBottom": "2rem"}),
        dc.Grid(
            [
                kpi("Orders today", "128", "shopping--cart", "+12%", "green"),
                kpi("Revenue", "$9,410", "currency--dollar", "+4%", "green"),
                kpi("Returns", "6", "renew", "+2", "red"),
                kpi("Open tickets", "14", "help", "-3", "blue"),
            ],
            row_gap=5,
        ),
        html.Div(
            [
                dc.SelectableTag(id="pin", label="Pinned"),
                dc.DismissibleTag(id="filter", label="Store: New York", type="blue"),
                dc.OperationalTag(id="refresh", label="Refresh", icon=dc.icon("renew")),
            ],
            style={"display": "flex", "gap": "0.5rem", "margin": "2rem 0 1rem"},
        ),
        dc.Tabs(
            id="period",
            tabs=[
                {"label": "This week", "value": "week"},
                {"label": "This month", "value": "month"},
                {"label": "This year", "value": "year", "disabled": True},
            ],
            children=[html.P("Weekly figures."), html.P("Monthly figures."), html.P("Yearly figures.")],
        ),
        dc.ExpandableTile(
            summary=html.P("Notes from the morning meeting", className="cds--type-heading-compact-01"),
            children=html.P("Restock sizes M and L before the weekend."),
            style={"marginTop": "1.5rem"},
        ),
        dc.Accordion(
            [
                dc.AccordionItem(title="Shipping policy", children=html.P("Orders ship within two days.")),
                dc.AccordionItem(title="Returns policy", children=html.P("Returns are free for 30 days."), open=True),
            ],
            style={"marginTop": "1.5rem"},
        ),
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
dash.register_page("overview", path="/overview", name="Overview", order=1, layout=overview_page, icon="dashboard")
dash.register_page("account", path="/account", name="Account", order=2, layout=account_page, icon="user")
dash.register_page("about", path="/about", name="About", order=3, layout=about_page, icon="information")

app.layout = dc.Page(
    dash.page_container,
    title="Order desk",
    logo=html.Img(src=app.get_asset_url("logo.svg"), alt="", height=20),
    header_content=dc.Select(
        id="store",
        label="Store",
        hide_label=True,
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
    Input("tip", "value"),
    Input("place", "n_clicks"),
    Input("store", "value"),
)
def summarize(name, size, quantity, country, delivery, extras, tip, n_clicks, store):
    parts = [f"{name or 'Someone'} wants {quantity or '?'} × size {size} from the {store} store."]
    parts.append(f"Ship {delivery} to {country or '?'}" + (f", with {', '.join(extras).lower()}." if extras else "."))
    parts.append(f"Tip: {tip if tip is not None else 0}%.")
    if n_clicks:
        parts.append(f"Orders placed: {n_clicks}.")
    return " ".join(parts)


@callback(
    Output("name", "value"),
    Output("quantity", "value"),
    Output("country", "value"),
    Output("extras", "value"),
    Output("notes", "value"),
    Input("clear", "n_clicks"),
    prevent_initial_call=True,
)
def clear(_):
    return "", None, None, [], ""


@callback(
    Output("account-summary", "children"),
    Input("password", "value"),
    Input("contact", "value"),
    Input("topics", "value"),
    Input("compact", "value"),
)
def summarize_account(password, contact, topics, compact):
    strength = "none" if not password else "short" if len(password) < 8 else "OK"
    return (
        f"Password: {strength}. Contact: {contact}. Topics: {', '.join(topics or []) or 'none'}. "
        f"Compact layout: {'on' if compact else 'off'}."
    )


if __name__ == "__main__":
    app.run(debug=True)
