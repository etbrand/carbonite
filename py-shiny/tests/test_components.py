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
    assert "home" in sc.carbon_icon_names("^home\|")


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
