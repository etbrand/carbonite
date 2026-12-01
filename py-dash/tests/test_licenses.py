"""The license notices: shipped in the package, and in step with the R package's."""

from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent.parent  # py-dash/
R_LICENSES = HERE.parent / "r-shiny" / "inst" / "licenses"

# Bundled only by Dash (py-dash/src/, not srcjs/core.js)
DASH_ONLY = {"d3-format-ISC.txt"}


def test_license_files_exist():
    assert (HERE / "LICENSE").read_text(encoding="utf-8").startswith("MIT License")
    notice = (HERE / "NOTICE").read_text(encoding="utf-8")

    # Every license text NOTICE refers to is there, and every text is referred to
    texts = {path.name for path in (HERE / "LICENSES").glob("*.txt")}
    referred = {name for name in texts if f"LICENSES/{name}" in notice}
    assert texts and referred == texts


@pytest.mark.skipif(not R_LICENSES.is_dir(), reason="needs the repository's r-shiny/ (not in an sdist)")
def test_license_texts_match_the_r_package():
    # The bundles share srcjs/core.js, so they bundle the same third-party
    # code (and Dash its own, DASH_ONLY). Hatchling can only ship files from
    # inside py-dash/, hence copies.
    r_texts = {path.name: path.read_bytes() for path in R_LICENSES.glob("*.txt")}
    dash_texts = {path.name: path.read_bytes() for path in (HERE / "LICENSES").glob("*.txt") if path.name not in DASH_ONLY}
    assert dash_texts == r_texts
