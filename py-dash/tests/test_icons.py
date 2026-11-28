"""dash_carbonite.icon(), icon_names() and page_nav_items(): no browser needed."""

import dash
import pytest

import dash_carbonite as dc


def test_icon_returns_artwork_at_a_size():
    home = dc.icon("home")

    assert home["view_box"] == "0 0 32 32"
    assert home["size"] == 16
    assert home["svg"].startswith("<path ")
    assert dc.icon("home", size=32)["size"] == 32


def test_icon_uses_carbons_small_artwork_where_it_differs():
    # Carbon draws some icons differently at 16px than at 32px
    differing = [
        name for name in dc.icon_names() if dc.icon(name, 16)["svg"] != dc.icon(name, 32)["svg"]
    ]
    assert differing, "expected some icons with separate small artwork"


def test_icon_validates_size():
    with pytest.raises(ValueError, match="size must be one of 16, 20, 24, 32"):
        dc.icon("home", size=18)


@pytest.mark.parametrize(
    ("name", "suggestion"),
    [("Home", "home"), ("trash", "trash-can"), ("chevron-down", "chevron--down")],
)
def test_unknown_icons_get_suggestions(name, suggestion):
    with pytest.raises(ValueError, match=f'Unknown Carbon icon "{name}".*"{suggestion}"'):
        dc.icon(name)


def test_icon_rejects_non_strings():
    with pytest.raises(ValueError, match="non-empty string"):
        dc.icon(None)


def test_icon_names_searches_names_and_aliases():
    names = dc.icon_names()
    assert len(names) > 2000
    assert "home" in names

    charts = dc.icon_names("chart")
    assert "chart--bar" in charts
    assert all(name in names for name in charts)
    # Case-insensitive, and searches aliases ("bin" is an alias of trash-can)
    assert "trash-can" in dc.icon_names("BIN")


def test_page_nav_items_uses_page_icons():
    pages = [
        {"name": "Home", "relative_path": "/", "icon": "home"},
        {"name": "Reports", "relative_path": "/reports", "icon": dc.icon("report", size=20)},
        {"name": "Help", "relative_path": "/help"},
    ]
    items = dc.page_nav_items(pages)

    assert [(item.children, item.href) for item in items] == [("Home", "/"), ("Reports", "/reports"), ("Help", "/help")]
    assert items[0].icon == dc.icon("home")
    assert items[1].icon["size"] == 20
    assert "icon" not in items[2].to_plotly_json()["props"]


def test_page_nav_items_reports_unknown_page_icons():
    with pytest.raises(ValueError, match='Unknown Carbon icon "nope"'):
        dc.page_nav_items([{"name": "X", "relative_path": "/x", "icon": "nope"}])


def test_page_nav_items_defaults_to_the_registry(monkeypatch):
    registry = {"a": {"name": "A", "relative_path": "/a"}}
    monkeypatch.setattr(dash, "page_registry", registry)

    assert [item.href for item in dc.page_nav_items()] == ["/a"]
