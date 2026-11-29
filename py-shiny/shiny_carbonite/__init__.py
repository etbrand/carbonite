"""IBM's Carbon Design System for Shiny for Python.

The same components as the R package carbonite, with the same names: the
browser side (the Carbon bundle and its Shiny input bindings) is shared with
it, from srcjs/ in the repository.
"""

from ._dependencies import carbon_dependency, carbon_page_dependency
from ._icons import carbon_icon, carbon_icon_names
from ._inputs import carbon_button, carbon_text_input, update_carbon_button, update_carbon_text_input
from ._page import carbon_header, carbon_nav_item, carbon_page, carbon_panel, carbon_sidebar
from ._version import __version__

__all__ = [
    "__version__",
    "carbon_button",
    "carbon_dependency",
    "carbon_header",
    "carbon_icon",
    "carbon_icon_names",
    "carbon_nav_item",
    "carbon_page",
    "carbon_page_dependency",
    "carbon_panel",
    "carbon_sidebar",
    "carbon_text_input",
    "update_carbon_button",
    "update_carbon_text_input",
]
