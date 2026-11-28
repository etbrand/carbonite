"""Browser tests: dash_carbonite components in a real Dash app, with Carbon loaded.

Run with `uv run pytest` after `npm run build`. Uses Dash's dash_duo fixture,
which drives Chrome (headless; see pyproject.toml).
"""

from dash import Dash, Input, Output, html
from selenium.webdriver.common.by import By

import dash_carbonite as dc


def shadow_input(dash_duo, selector):
    """The <input> inside a Carbon component's shadow root."""
    host = dash_duo.find_element(selector)
    return host.shadow_root.find_element(By.CSS_SELECTOR, "input")


def test_button_counts_clicks(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div([dc.Button("Go", id="go", kind="secondary"), html.P(id="out")])

    @app.callback(Output("out", "children"), Input("go", "n_clicks"))
    def show(n_clicks):
        return f"clicks: {n_clicks}"

    dash_duo.start_server(app)
    # Like html.Button: None until the first click (Dash sends only props set in the layout)
    dash_duo.wait_for_text_to_equal("#out", "clicks: None")

    # Carbon has upgraded the element and rendered the kind
    assert dash_duo.driver.execute_script("return document.getElementById('go').kind") == "secondary"

    dash_duo.find_element("#go").click()
    dash_duo.wait_for_text_to_equal("#out", "clicks: 1")
    dash_duo.find_element("#go").click()
    dash_duo.wait_for_text_to_equal("#out", "clicks: 2")

    # No browser errors, including 404s for the bundle or its fonts
    assert dash_duo.get_logs() == []


def test_text_input_reports_typing_and_takes_callback_values(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(
        [
            dc.TextInput(id="name", label="Name"),
            dc.Button("Clear", id="clear"),
            html.P(id="out"),
        ]
    )

    @app.callback(Output("out", "children"), Input("name", "value"))
    def show(value):
        return f"value: {value!r}"

    @app.callback(Output("name", "value"), Input("clear", "n_clicks"), prevent_initial_call=True)
    def clear(_):
        return ""

    dash_duo.start_server(app)
    # Like dcc.Input: None until typed in or set
    dash_duo.wait_for_text_to_equal("#out", "value: None")

    shadow_input(dash_duo, "#name").send_keys("Ada")
    dash_duo.wait_for_text_to_equal("#out", "value: 'Ada'")

    dash_duo.find_element("#clear").click()
    dash_duo.wait_for_text_to_equal("#out", "value: ''")
    assert shadow_input(dash_duo, "#name").get_attribute("value") == ""

    assert dash_duo.get_logs() == []


def test_fonts_are_served(dash_duo):
    app = Dash(__name__)
    app.layout = html.Div(dc.Button("Go", id="go"))
    dash_duo.start_server(app)
    dash_duo.find_element("#go")

    # The CSS refers to the fonts relative to itself; fetch one the same way
    status = dash_duo.driver.execute_async_script(
        """
        const done = arguments[arguments.length - 1];
        const css = [...document.querySelectorAll("link[rel=stylesheet]")]
            .find(link => link.href.includes("dash_carbonite"));
        fetch(new URL("fonts/IBMPlexSans-Regular-Latin1.woff2", css.href))
            .then(response => done([response.status, response.headers.get("content-type")]));
        """
    )
    assert status == [200, "font/woff2"]
