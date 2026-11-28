"""The Dash pages app for the shared browser tests (e2e/tests/pages.spec.mjs).

A Dash Pages app with a side nav and three pages, routed by the URL's path.
The R app (e2e/apps/r/pages.R) has the same pages and behaviour, routed by
the URL's #hash: see e2e/README.md. With CARBONITE_RAIL=1, the side nav is
a rail (for tests/rail.spec.mjs).

Run from py-dash/, e.g. `uv run python ../e2e/apps/dash/pages.py 8904`.
"""

import logging
import os
import sys

import dash
from dash import Dash, html

import dash_carbonite as dc

logging.getLogger("werkzeug").setLevel(logging.ERROR)

app = Dash(__name__, title="carbonite e2e pages (Dash)", use_pages=True, pages_folder="")


def page_content(name):
    """A page: its heading, then enough content to scroll."""
    return html.Div(
        [
            html.H1(name, className="page-heading"),
            html.Div(f"{name} content", className="filler", style={"height": "2500px"}),
        ]
    )


dash.register_page("home", path="/", name="Home", order=0, icon="home", layout=page_content("Home"))
dash.register_page("reports", path="/reports", name="Reports", order=1, icon="report", layout=page_content("Reports"))
dash.register_page(
    "settings", path="/settings", name="Settings", order=2, icon="settings", layout=page_content("Settings")
)

app.layout = dc.Page(
    dash.page_container,
    title="carbonite e2e pages (Dash)",
    sidebar=dc.SideNav(dc.page_nav_items(), rail=os.environ.get("CARBONITE_RAIL") == "1"),
)

if __name__ == "__main__":
    app.run(port=int(sys.argv[1]) if len(sys.argv) > 1 else 8904)
