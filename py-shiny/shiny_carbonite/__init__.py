"""IBM's Carbon Design System for Shiny for Python.

The same components as the R package carbonite, with the same names: the
browser side (the Carbon bundle and its Shiny input bindings) is shared with
it, from srcjs/ in the repository.
"""

import mimetypes as _mimetypes
from pathlib import Path as _Path

# The Carbon bundle and icon data are built (by `npm run build` in srcjs/) and
# aren't in git: a copy without them, e.g. installed straight from the
# repository, would render pages with no Carbon components
_here = _Path(__file__).parent
if not (_here / "www" / "carbon" / "carbonite.min.js").exists() or not (_here / "icons.json.gz").exists():
    raise ImportError(
        "shiny_carbonite is missing its built files (the Carbon bundle and icon data). "
        "Install a released wheel (from PyPI, or the `dev` release on GitHub: "
        "https://github.com/etbrand/carbonite/releases/tag/dev) rather than from the "
        "repository's source; in a clone, run `npm install && npm run build` in srcjs/ first."
    )

# The bundled IBM Plex fonts are .woff2 files, which Python before 3.11 doesn't
# know, so it would serve them as application/octet-stream
_mimetypes.add_type("font/woff2", ".woff2")

from ._choice_inputs import (
    carbon_checkbox_group,
    carbon_combobox,
    carbon_dropdown,
    carbon_multiselect,
    carbon_number_input,
    carbon_password_input,
    carbon_radio_group,
    carbon_select,
    carbon_textarea,
    carbon_toggle,
    update_carbon_checkbox_group,
    update_carbon_combobox,
    update_carbon_dropdown,
    update_carbon_multiselect,
    update_carbon_number_input,
    update_carbon_password_input,
    update_carbon_radio_group,
    update_carbon_select,
    update_carbon_textarea,
    update_carbon_toggle,
)
from ._controls import (
    carbon_content_switcher,
    carbon_file_uploader,
    carbon_menu_button,
    carbon_menu_divider,
    carbon_menu_item,
    carbon_overflow_menu,
    carbon_submenu,
    carbon_switch,
    update_carbon_content_switcher,
    update_carbon_menu,
)
from ._dependencies import carbon_dependency, carbon_page_dependency
from ._display import (
    carbon_accordion,
    carbon_accordion_item,
    carbon_dismissible_tag,
    carbon_expandable_tile,
    carbon_operational_tag,
    carbon_selectable_tag,
    carbon_tab,
    carbon_tabs,
    carbon_tag,
    carbon_tile,
    update_carbon_accordion_item,
    update_carbon_expandable_tile,
    update_carbon_tabs,
    update_carbon_tag,
)
from ._feedback import (
    carbon_inline_notification,
    carbon_modal,
    carbon_modal_close_button,
    carbon_popover,
    carbon_progress_bar,
    carbon_progress_indicator,
    carbon_progress_step,
    remove_carbon_modal,
    remove_carbon_notification,
    show_carbon_modal,
    show_carbon_notification,
    update_carbon_popover,
    update_carbon_progress_bar,
    update_carbon_progress_indicator,
)
from ._icons import carbon_icon, carbon_icon_names
from ._inputs import carbon_button, carbon_text_input, update_carbon_button, update_carbon_text_input
from ._layout import carbon_column, carbon_grid, carbon_structured_list, update_carbon_structured_list
from ._page import carbon_header, carbon_nav_item, carbon_page, carbon_panel, carbon_sidebar
from ._table import (
    carbon_table,
    carbon_table_column,
    carbon_table_output,
    carbon_table_toolbar,
    render_carbon_table,
    update_carbon_table_selection,
)
from ._pickers import (
    carbon_date_picker,
    carbon_date_range_picker,
    carbon_slider,
    carbon_time_picker,
    update_carbon_date_picker,
    update_carbon_slider,
    update_carbon_time_picker,
)
from ._version import __version__

__all__ = [
    "render_carbon_table",
    "__version__",
    "carbon_accordion",
    "carbon_accordion_item",
    "carbon_button",
    "carbon_checkbox_group",
    "carbon_column",
    "carbon_combobox",
    "carbon_content_switcher",
    "carbon_date_picker",
    "carbon_date_range_picker",
    "carbon_dependency",
    "carbon_dismissible_tag",
    "carbon_dropdown",
    "carbon_expandable_tile",
    "carbon_file_uploader",
    "carbon_grid",
    "carbon_header",
    "carbon_icon",
    "carbon_icon_names",
    "carbon_inline_notification",
    "carbon_menu_button",
    "carbon_menu_divider",
    "carbon_menu_item",
    "carbon_modal",
    "carbon_modal_close_button",
    "carbon_multiselect",
    "carbon_nav_item",
    "carbon_number_input",
    "carbon_operational_tag",
    "carbon_overflow_menu",
    "carbon_page",
    "carbon_page_dependency",
    "carbon_panel",
    "carbon_password_input",
    "carbon_popover",
    "carbon_progress_bar",
    "carbon_progress_indicator",
    "carbon_progress_step",
    "carbon_radio_group",
    "carbon_select",
    "carbon_selectable_tag",
    "carbon_sidebar",
    "carbon_slider",
    "carbon_structured_list",
    "carbon_submenu",
    "carbon_switch",
    "carbon_tab",
    "carbon_table",
    "carbon_table_column",
    "carbon_table_output",
    "carbon_table_toolbar",
    "carbon_tabs",
    "carbon_tag",
    "carbon_text_input",
    "carbon_textarea",
    "carbon_tile",
    "carbon_time_picker",
    "carbon_toggle",
    "remove_carbon_modal",
    "remove_carbon_notification",
    "show_carbon_modal",
    "show_carbon_notification",
    "update_carbon_accordion_item",
    "update_carbon_button",
    "update_carbon_checkbox_group",
    "update_carbon_combobox",
    "update_carbon_content_switcher",
    "update_carbon_date_picker",
    "update_carbon_dropdown",
    "update_carbon_expandable_tile",
    "update_carbon_menu",
    "update_carbon_multiselect",
    "update_carbon_number_input",
    "update_carbon_password_input",
    "update_carbon_popover",
    "update_carbon_progress_bar",
    "update_carbon_progress_indicator",
    "update_carbon_radio_group",
    "update_carbon_select",
    "update_carbon_slider",
    "update_carbon_structured_list",
    "update_carbon_table_selection",
    "update_carbon_tabs",
    "update_carbon_tag",
    "update_carbon_text_input",
    "update_carbon_textarea",
    "update_carbon_time_picker",
    "update_carbon_toggle",
]
