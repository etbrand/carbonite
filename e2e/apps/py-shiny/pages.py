"""The Shiny for Python pages app for the shared browser tests
(e2e/tests/pages.spec.mjs): a carbon_page() with a side nav and three panels,
routed by the URL's #hash, like the R app (e2e/apps/r/pages.R). With
CARBONITE_RAIL=1, the side nav is a rail (for tests/rail.spec.mjs).

Run from py-shiny/ (so its environment is used), e.g.
    uv run shiny run ../e2e/apps/py-shiny/pages.py --port 8909
"""

import os

from htmltools import tags
from shiny import App

import shiny_carbonite as sc


def page_content(name):
    """A page: its heading, then enough content to scroll."""
    return [
        tags.h1(name, class_="page-heading"),
        tags.div(f"{name} content", class_="filler", style="height: 2500px;"),
    ]


app_ui = sc.carbon_page(
    sc.carbon_panel("home", *page_content("Home")),
    sc.carbon_panel("reports", *page_content("Reports")),
    sc.carbon_panel("settings", *page_content("Settings")),
    title="carbonite e2e pages (Shiny for Python)",
    sidebar=sc.carbon_sidebar(
        sc.carbon_nav_item("home", "Home", icon="home"),
        sc.carbon_nav_item("reports", "Reports", icon="report"),
        sc.carbon_nav_item("settings", "Settings", icon="settings"),
        rail=os.environ.get("CARBONITE_RAIL") == "1",
    ),
)

app = App(app_ui, None)
