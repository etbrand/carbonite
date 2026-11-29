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
