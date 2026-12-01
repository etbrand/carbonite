"""The application shell: carbon_page() with its header, side navigation and
panels, routed by the URL's #hash (srcjs/carbon-page.js, shared with the R
package)."""

from __future__ import annotations

from htmltools import Tag, TagAttrValue, TagChild, TagList, tags

from ._dependencies import carbon_dependency, carbon_page_dependency
from ._icons import carbon_icon, check_icon_name, slot_icon
from ._utils import build_carbon_tag, check_bool


def _header_logo(logo: str | Tag | TagList) -> Tag:
    # Decorative (the title names the link), so hidden from screen readers
    if isinstance(logo, str):
        check_icon_name(logo, arg="logo")
        logo = carbon_icon(logo, size=20)
    elif not isinstance(logo, (Tag, TagList)):
        raise TypeError('`logo` must be an icon name, like "earth--filled", or a tag, such as carbon_icon() or img().')
    return tags.span(logo, class_="carbonite-header-logo", aria_hidden="true")


def carbon_header(
    title: TagChild = "Application",
    menu_button: bool = True,
    content: TagChild = None,
    logo: str | Tag | TagList | None = None,
) -> Tag:
    """A Carbon UI shell header: the app's name (and logo), a menu button for
    the side navigation, and optional content on the right.

    :func:`carbon_page` makes one; use this for a page of your own.
    """
    return build_carbon_tag(
        "cds-header",
        Tag("cds-header-menu-button", {"button-label-active": "Close menu", "button-label-inactive": "Open menu"}) if menu_button else None,
        # The logo and title are separate elements inside the one name link,
        # so carbonite.scss can lay them out and drop the title text on small
        # screens
        Tag(
            "cds-header-name",
            {"href": "#", "class": "carbonite-header-name--logo" if logo is not None else None},
            _header_logo(logo) if logo is not None else None,
            tags.span(title, class_="carbonite-header-title"),
        ),
        # Carbon's global-actions area, pushed to the right (carbonite.scss)
        tags.div(content, class_="cds--header__global carbonite-header-content") if content is not None else None,
    )


def carbon_panel(id: str, *args: TagChild, **kwargs: TagAttrValue) -> Tag:
    """A page of a :func:`carbon_page`, shown when the URL's #hash is its
    ``id`` (e.g. from a :func:`carbon_nav_item` with that route). Keyword
    arguments are attributes of its ``<div>``, e.g. ``class_`` (added to
    its own class)."""
    return tags.div(*args, id=id, **kwargs).add_class("carbon-panel", prepend=True)


def carbon_nav_item(route: str, label: TagChild, icon: str | Tag | None = None) -> Tag:
    """A link in a :func:`carbon_sidebar` to the :func:`carbon_panel` whose
    ``id`` is ``route``, with an optional icon (a name or a
    :func:`carbon_icon`)."""
    return build_carbon_tag(
        "cds-side-nav-link",
        slot_icon(icon, slot="title-icon") if icon is not None else None,
        label,
        attrs={"href": f"#{route}", "data-route": route, "data-carbon-nav": ""},
    )


def carbon_sidebar(*args: TagChild, rail: bool = False, **kwargs: TagAttrValue) -> Tag:
    """The side navigation of a :func:`carbon_page`: its
    :func:`carbon_nav_item` links. With ``rail=True``, it collapses to a strip
    of icons that expands on hover. Keyword arguments are attributes of the
    ``cds-side-nav``."""
    check_bool(rail, "rail")
    # The links go in Carbon's nav list (role="list"; each link a listitem)
    return build_carbon_tag(
        "cds-side-nav",
        Tag("cds-side-nav-items", *args),
        attrs={"id": "carbon-sidebar", "collapse-mode": "rail" if rail else None, **kwargs},
    )


def _is_panel(x: object) -> bool:
    return isinstance(x, Tag) and "carbon-panel" in str(x.attrs.get("class", "")).split()


def _panels(items: object) -> list[Tag]:
    """The carbon_panel()s in page content, looking inside TagLists, lists and
    tuples (but not inside other tags: panels are top-level routes)."""
    if _is_panel(items):
        return [items]  # type: ignore[list-item]
    if isinstance(items, (TagList, list, tuple)):
        return [panel for item in items for panel in _panels(item)]
    return []


def _is_rail(sidebar: object) -> bool:
    return isinstance(sidebar, Tag) and sidebar.attrs.get("collapse-mode") == "rail"


def carbon_page(
    *args: TagChild,
    title: TagChild = "Application",
    theme: str = "white",
    sidebar: Tag | None = None,
    default_route: str | None = None,
    header_content: TagChild = None,
    window_title: str | None = None,
    logo: str | Tag | TagList | None = None,
) -> Tag:
    """A Carbon application page: a header, optional side navigation
    (:func:`carbon_sidebar`), and the content, typically
    :func:`carbon_panel`s routed by the URL's #hash.

    Parameters
    ----------
    *args
        The page's content.
    title
        The app's name, in the header.
    theme
        Carbon's theme: ``"white"``, ``"g10"`` (light), ``"g90"`` or ``"g100"``
        (dark).
    sidebar
        A :func:`carbon_sidebar`.
    default_route
        The panel shown when the URL has no #hash: a panel's ``id``. Defaults
        to the first panel.
    header_content
        Content for the right of the header.
    window_title
        The browser tab's title. Defaults to ``title`` when that's text.
    logo
        An icon name or a tag shown before the title.
    """
    panels = _panels(list(args))
    ids = [str(panel.attrs.get("id")) for panel in panels]
    duplicated = sorted({id for id in ids if ids.count(id) > 1})
    if duplicated:
        raise ValueError(f"Each carbon_panel() needs a unique `id`; duplicated: {', '.join(duplicated)}.")

    if default_route is None:
        default_route = ids[0] if ids else None
    elif default_route not in ids:
        raise ValueError(f"`default_route` must be the `id` of a carbon_panel(): {', '.join(ids) or 'there are none'}.")

    for panel in panels:
        if panel.attrs.get("id") == default_route:
            panel.add_class("active")

    if window_title is None and isinstance(title, str):
        window_title = title

    classes = ["carbon-app", "carbonite-page"]
    classes.append("carbonite-page--sidebar" if sidebar is not None else "carbon-app--no-sidebar")
    if _is_rail(sidebar):
        classes.append("carbon-app--rail carbonite-page--rail")

    return tags.html(
        tags.head(
            # Without a viewport tag, phones lay the page out at desktop
            # width and shrink it, so Carbon's breakpoints never apply
            tags.meta(name="viewport", content="width=device-width, initial-scale=1"),
            tags.title(window_title) if window_title is not None else None,
        ),
        tags.body(
            carbon_dependency(),
            carbon_page_dependency(),
            # The .carbonite-page classes lay the page out (carbonite.scss,
            # shared with the other packages)
            tags.div(
                # The menu button only toggles the side navigation
                carbon_header(title, menu_button=sidebar is not None, content=header_content, logo=logo),
                sidebar,
                tags.main(*args, id="carbon-main", class_="carbon-main carbonite-page__main"),
                {"data-default-route": default_route},
                id="carbon-app",
                class_=" ".join(classes),
            ),
        ),
        data_carbon_theme=theme,
    )
