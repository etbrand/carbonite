"""The HTML dependencies: the Carbon bundle shared with the R package
(srcjs/, built into www/carbon by `npm run build` there), and the page CSS."""

from __future__ import annotations

from htmltools import HTMLDependency

from ._version import __version__


def carbon_dependency() -> HTMLDependency:
    """The Carbon components, styles and Shiny bindings.

    Loaded with `defer`, so Carbon's elements are defined after the page is
    parsed: otherwise an element can be upgraded before its children exist,
    and e.g. `cds-table` caches a null header row and throws on every update.
    """
    return HTMLDependency(
        name="carbon",
        version=__version__,
        source={"package": "shiny_carbonite", "subdir": "www/carbon"},
        script={"src": "carbonite.min.js", "defer": ""},
        stylesheet={"href": "carbonite.min.css"},
        # The IBM Plex fonts the CSS refers to
        all_files=True,
    )


def carbon_page_dependency() -> HTMLDependency:
    """The page's panel CSS, for `carbon_page()` (its routing between panels
    is in the main bundle)."""
    return HTMLDependency(
        name="carbon-page",
        version=__version__,
        source={"package": "shiny_carbonite", "subdir": "www"},
        stylesheet={"href": "carbon-page.css"},
    )
