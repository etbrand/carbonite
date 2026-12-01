"""The components' markup, arguments and update messages, beyond what the
parity tests (test_parity.py) cover."""

from __future__ import annotations

import pytest
from htmltools import TagList
from shiny import module
from shiny.module import ResolvedId
from shiny.session import session_context

import shiny_carbonite as sc


class FakeSession:
    """Records the input messages an update function sends."""

    def __init__(self):
        self.ns = ResolvedId("")
        self.messages = []

    def send_input_message(self, id, message):
        self.messages.append((id, message))


def html(tag) -> str:
    return TagList(tag).render()["html"]


def test_components_attach_the_carbon_bundle():
    deps = TagList(sc.carbon_text_input("x")).get_dependencies()
    assert [dep.name for dep in deps] == ["carbon"]
    assert deps[0].script == [{"src": "carbonite.min.js", "defer": ""}]


def test_ids_are_namespaced_in_modules():
    @module.ui
    def form():
        return TagList(sc.carbon_text_input("name"), sc.carbon_button("go", "Go"))

    rendered = html(form("profile"))
    assert 'id="profile-name"' in rendered
    assert 'id="profile-go"' in rendered


def test_update_functions_send_r_s_message_keys():
    session = FakeSession()
    with session_context(session):
        sc.update_carbon_text_input("name", value="Ada", helper_text="Done")
        sc.update_carbon_button("go", label="Stop", kind="danger", icon=False)
        sc.update_carbon_button("go", icon="add")

    assert session.messages[0] == ("name", {"value": "Ada", "helperText": "Done"})
    assert session.messages[1] == ("go", {"label": "Stop", "kind": "danger", "icon": ""})
    assert session.messages[2][1]["icon"].startswith("<svg") and 'slot="icon"' in session.messages[2][1]["icon"]


def test_choices_are_checked():
    with pytest.raises(ValueError, match="`kind` must be one of"):
        sc.carbon_button("go", "Go", kind="huge")
    with pytest.raises(ValueError, match="`size` must be one of"):
        sc.carbon_text_input("x", size="xxl")


def test_icons_suggest_near_names():
    with pytest.raises(ValueError, match='Did you mean "chevron--down"'):
        sc.carbon_icon("chevron-down")
    # The pattern is matched against "name|friendly name|aliases"
    assert "home" in sc.carbon_icon_names(r"^home\|")


def test_page_activates_the_default_route_and_marks_the_layout():
    page = html(
        sc.carbon_page(
            sc.carbon_panel("home", "Home"),
            sc.carbon_panel("about", "About"),
            default_route="about",
            sidebar=sc.carbon_sidebar(sc.carbon_nav_item("home", "Home"), rail=True),
            title="My app",
        )
    )
    assert 'data-carbon-theme="white"' in page
    assert '<title>My app</title>' in page
    assert 'class="carbon-panel active"' in page and 'id="about"' in page
    assert "carbonite-page--rail" in page and 'collapse-mode="rail"' in page
    assert 'data-default-route="about"' in page


def test_page_checks_its_panels():
    with pytest.raises(ValueError, match="unique `id`"):
        sc.carbon_page(sc.carbon_panel("a"), sc.carbon_panel("a"))
    with pytest.raises(ValueError, match="`default_route`"):
        sc.carbon_page(sc.carbon_panel("a"), default_route="b")


class FakeUISession(FakeSession):
    """Also records insert_ui() and remove_ui(), and sends custom messages."""

    def __init__(self):
        super().__init__()
        self.ui = []

    def _process_ui(self, ui):
        return {"html": TagList(ui).render()["html"], "deps": []}

    def _send_insert_ui(self, selector, multiple, where, content):
        self.ui.append(("insert", selector, where, content["html"]))

    def _send_remove_ui(self, selector, multiple):
        self.ui.append(("remove", selector, multiple))

    def on_flushed(self, callback, once=False):
        callback()

    def _send_message_sync(self, message):
        self.messages.append(("custom", message))


def test_show_carbon_modal_replaces_any_modal_showing():
    session = FakeUISession()
    with session_context(session):
        sc.show_carbon_modal(sc.carbon_modal("Body", title="Confirm"))
        sc.remove_carbon_modal()
        with pytest.raises(TypeError, match="carbon_modal"):
            sc.show_carbon_modal(sc.carbon_tile("Not a modal"))

    assert session.ui[0] == ("remove", ".carbon-modal-wrapper", True)
    kind, selector, where, html_ = session.ui[1]
    assert (kind, selector, where) == ("insert", "body", "beforeEnd")
    assert html_.startswith('<div class="carbon-modal-wrapper">') and "<cds-modal open" in html_
    assert session.ui[2] == ("remove", ".carbon-modal-wrapper", True)


def test_show_carbon_notification_inserts_a_toast_and_returns_its_id():
    session = FakeUISession()
    with session_context(session):
        id = sc.show_carbon_notification("Saved", subtitle="3 rows", kind="success", duration=2.5, caption="Now")
        sc.show_carbon_notification("Again", id="saved")
        sc.remove_carbon_notification("saved")
        with pytest.raises(ValueError, match="duration"):
            sc.show_carbon_notification("Bad", duration=0)

    assert id.startswith("carbonite-notification-")
    toast = session.ui[0][3]
    assert f'id="{id}"' in toast and 'class="carbonite-toast"' in toast and 'timeout="2500"' in toast
    assert 'slot="caption"' in toast and 'kind="success"' in toast
    # A toast with an id replaces the one showing
    assert session.ui[1] == ("remove", "#saved", False)
    assert session.ui[3] == ("remove", "#saved", False)


def test_update_carbon_progress_bar_makes_a_bar_indeterminate_with_nan():
    import math

    session = FakeUISession()
    with session_context(session):
        sc.update_carbon_progress_bar("bar", value=math.nan)
    assert session.messages == [("custom", {"custom": {"carbonite-progress-bar": {"id": "bar", "value": None}}})]


def test_table_cells_formatters_and_sort_values():
    import datetime

    table = html(
        sc.carbon_table(
            [
                {"name": "Ann", "price": 1234.5, "joined": datetime.date(2026, 1, 2), "note": None},
                {"name": "Bob", "price": float("nan"), "joined": datetime.date(1970, 1, 3), "note": "x"},
            ],
            columns={"price": sc.carbon_table_column("Price", formatter=lambda x: f"${x:,.2f}" if x == x else "")},
            sortable=True,
        )
    )
    # The formatter shows each value; the column still sorts by value
    assert "$1,234.50" in table and 'data-sort-value="1234.5"' in table
    # Dates sort by days since 1970, as in R
    assert 'data-sort-value="20455"' in table and 'data-sort-value="2"' in table
    assert table.count('data-sort-type="numeric"') == 2
    # Missing values are empty cells
    assert "<cds-table-cell></cds-table-cell>" in table


def test_table_row_details_from_a_function_of_the_row_and_its_number():
    rows = [{"name": "Ann"}, {"name": "Bob"}]
    one = html(sc.carbon_table(rows, row_details=lambda row: f"About {row['name']}" if row["name"] == "Ann" else None))
    assert "About Ann" in one and one.count("data-empty") == 1

    two = html(sc.carbon_table(rows, row_details=lambda row, i: f"Row {i}"))
    assert "Row 1" in two and "Row 2" in two

    with pytest.raises(ValueError, match="one element per row"):
        sc.carbon_table(rows, row_details=["only one"])
    with pytest.raises(ValueError, match="`expand_all` needs `row_details`"):
        sc.carbon_table(rows, expand_all=True)
    with pytest.raises(ValueError, match="Batch actions"):
        sc.carbon_table(rows, toolbar=sc.carbon_table_toolbar(batch_actions=sc.carbon_button("x", "X")))


def test_lazy_details_are_built_when_requested_and_sent_back():
    import asyncio

    from shiny_carbonite._table import _send_lazy_details

    rows = [{"name": "Ann"}, {"name": "Bob"}]
    table = sc.carbon_table(rows, row_details=lambda row: None if row["name"] == "Bob" else f"About {row['name']}", lazy_details=True)
    lazy = table._carbonite_lazy
    rendered = html(table)
    assert f'data-lazy-details="{lazy.token}"' in rendered and rendered.count("carbonite-details-loading") == 2

    class Session:
        def __init__(self):
            self.sent = []

        def _process_ui(self, ui):
            return {"html": TagList(ui).render()["html"], "deps": []}

        async def send_custom_message(self, type, message):
            self.sent.append((type, message))

    session = Session()
    asyncio.run(_send_lazy_details(session, "people", lazy, {"token": lazy.token, "rows": [1, 2, 2, 9, "x"]}))
    asyncio.run(_send_lazy_details(session, "people", lazy, {"token": "lazy-old", "rows": [1]}))

    assert len(session.sent) == 1
    name, message = session.sent[0]
    assert (name, message["table"], message["token"]) == ("carbonite-table-details", "people", lazy.token)
    assert message["details"] == [{"row": 1, "empty": False, "html": "About Ann", "deps": []}, {"row": 2, "empty": True}]


def test_table_ids_are_namespaced_in_modules():
    @module.ui
    def people():
        return TagList(sc.carbon_table([{"name": "Ann"}], id="table", selection="single"), sc.carbon_table_output("out"))

    rendered = html(people("mod"))
    assert 'id="mod-table"' in rendered and 'id="mod-out"' in rendered


# hide_label: Carbon's hide-label (the markup is checked against R's by the
# parity tests); its checks
HIDE_LABEL_INPUTS = {
    "carbon_select": lambda **kw: sc.carbon_select("x", choices=["a"], **kw),
    "carbon_dropdown": lambda **kw: sc.carbon_dropdown("x", choices=["a"], **kw),
    "carbon_combobox": lambda **kw: sc.carbon_combobox("x", choices=["a"], **kw),
    "carbon_multiselect": lambda **kw: sc.carbon_multiselect("x", choices=["a"], **kw),
    "carbon_text_input": lambda **kw: sc.carbon_text_input("x", **kw),
    "carbon_password_input": lambda **kw: sc.carbon_password_input("x", **kw),
    "carbon_textarea": lambda **kw: sc.carbon_textarea("x", **kw),
    "carbon_number_input": lambda **kw: sc.carbon_number_input("x", **kw),
}


@pytest.mark.parametrize("name", HIDE_LABEL_INPUTS)
def test_hide_label_hides_a_label_it_keeps(name):
    make = HIDE_LABEL_INPUTS[name]
    assert "hide-label" in str(make(label="Region", hide_label=True))
    assert "hide-label" not in str(make(label="Region"))

    for label in (None, "", "  "):
        with pytest.raises(ValueError, match="`hide_label=True` needs a `label`"):
            make(label=label, hide_label=True)
    with pytest.raises(TypeError, match="`hide_label` must be True or False"):
        make(label="Region", hide_label="yes")


@pytest.mark.parametrize("name", HIDE_LABEL_INPUTS)
def test_aria_label_points_to_label_and_hide_label(name):
    make = HIDE_LABEL_INPUTS[name]
    for attrs in ({"aria_label": "Region"}, {"aria-label": "Region"}, {"aria_labelledby": "heading"}):
        with pytest.raises(ValueError, match="hide_label=True"):
            make(**attrs)
