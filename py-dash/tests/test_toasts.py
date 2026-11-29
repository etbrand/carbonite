"""dc.toast() and dc.remove_toast(): the dicts sent to a Notifications area."""

import pytest

import dash_carbonite as dc


def test_toast_has_defaults_and_a_random_id():
    first = dc.toast("Saved")
    assert first == {
        "id": first["id"],
        "title": "Saved",
        "subtitle": None,
        "caption": None,
        "kind": "info",
        "duration": 5,
        "close_button": True,
        "low_contrast": False,
    }
    assert first["id"].startswith("toast-")
    assert dc.toast("Saved")["id"] != first["id"]


def test_toast_takes_its_options():
    toast = dc.toast("Failed", subtitle="Try again", kind="error", duration=None, caption="12:00", id="upload")
    assert (toast["id"], toast["kind"], toast["duration"], toast["caption"]) == ("upload", "error", None, "12:00")


@pytest.mark.parametrize("options", [{"kind": "danger"}, {"duration": 0}, {"duration": "5"}, {"duration": True}])
def test_toast_rejects_bad_options(options):
    with pytest.raises(ValueError):
        dc.toast("Saved", **options)


def test_remove_toast():
    assert dc.remove_toast("upload") == {"id": "upload", "action": "remove"}
