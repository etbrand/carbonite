"""A small example app: `uv run shiny run app.py`."""

from shiny import App, reactive, render, ui

import shiny_carbonite as sc

app_ui = sc.carbon_page(
    sc.carbon_panel(
        "home",
        sc.carbon_text_input("name", "Your name", placeholder="Ada"),
        sc.carbon_button("greet", "Greet", icon="send"),
        sc.carbon_button("clear", "Clear", kind="secondary"),
        ui.output_text("greeting"),
    ),
    sc.carbon_panel("about", "carbonite for Shiny for Python"),
    title="carbonite",
    logo="earth--filled",
    sidebar=sc.carbon_sidebar(
        sc.carbon_nav_item("home", "Home", icon="home"),
        sc.carbon_nav_item("about", "About", icon="information"),
    ),
)


def server(input, output, session):
    @render.text
    @reactive.event(input.greet)
    def greeting():
        return f"Hello, {input.name() or 'stranger'}!"

    @reactive.effect
    @reactive.event(input.clear)
    def _():
        sc.update_carbon_text_input("name", value="")


app = App(app_ui, server)
