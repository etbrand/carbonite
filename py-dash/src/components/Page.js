import React from "react";
import PropTypes from "prop-types";

const { createElement: h, useLayoutEffect } = React;

/**
 * A Carbon page: a header with the app's title, then the page's content.
 * Use it as the app's layout, e.g. `app.layout = dc.Page([...], title="Sales")`.
 */
export default function Page({
    id,
    children,
    title = "Application",
    logo,
    header_content,
    sidebar,
    theme = "white",
    className,
    style
}) {
    // The theme goes on <html>, as in the R package: a viewer whose system
    // is set to dark mode still gets the dark g100 theme (carbonite.scss)
    useLayoutEffect(() => {
        const root = document.documentElement;
        const previous = root.getAttribute("data-carbon-theme");

        root.setAttribute("data-carbon-theme", theme);
        return () => {
            if (previous === null) {
                root.removeAttribute("data-carbon-theme");
            } else {
                root.setAttribute("data-carbon-theme", previous);
            }
        };
    }, [theme]);

    // The same markup as the R package's header, for the shared header
    // styles in carbonite.scss: the logo and title are separate elements in
    // the one name link, and with a logo, small screens show only the logo.
    const name = h(
        "cds-header-name",
        { href: "#", class: logo == null ? undefined : "carbonite-header-name--logo" },
        // Decorative: the title names the link
        logo == null ? null : h("span", { className: "carbonite-header-logo", "aria-hidden": "true" }, logo),
        h("span", { className: "carbonite-header-title" }, title)
    );

    const hasSidebar = sidebar != null;

    return h(
        "div",
        {
            id,
            className: ["carbonite-page", hasSidebar && "carbonite-page--sidebar", className].filter(Boolean).join(" "),
            style
        },
        h(
            "cds-header",
            { "aria-label": typeof title === "string" ? title : undefined },
            // Opens and closes the side nav on small screens (Carbon hides
            // it on large ones, where the nav is always shown). Carbon's side
            // nav listens for its toggle event itself.
            hasSidebar
                ? h("cds-header-menu-button", {
                      "button-label-active": "Close menu",
                      "button-label-inactive": "Open menu"
                  })
                : null,
            name,
            header_content == null ? null : h("div", { className: "cds--header__global carbonite-header-content" }, header_content)
        ),
        sidebar,
        h("main", { className: "carbonite-page__main" }, children)
    );
}

Page.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The page's content, below the header.
     */
    children: PropTypes.node,

    /**
     * The app's name, shown in the header. (The browser tab's title is
     * `Dash(title=)`.)
     */
    title: PropTypes.node,

    /**
     * A logo shown before the title, e.g. `html.Img(src=..., height=24)`.
     * Images are scaled to at most 2rem (32px) tall. On small screens (under
     * 42rem, 672px) the header shows only the logo, so a long title doesn't
     * crowd it; screen readers still read the title.
     */
    logo: PropTypes.node,

    /**
     * Components shown on the right of the header, e.g. a small `Select`
     * with `hide_label=True` (its `label` still names it for screen
     * readers), or buttons. The header is 3rem (48px) tall.
     */
    header_content: PropTypes.node,

    /**
     * A `SideNav` with the app's `NavItem`s. On large screens (from 66rem,
     * 1056px) it's shown left of the content; on smaller ones a menu button
     * in the header opens it over the page.
     */
    sidebar: PropTypes.node,

    /**
     * Carbon's theme: "white" or "g10" (light), or "g90" or "g100" (dark).
     * Viewers whose system is set to dark mode get "g100".
     */
    theme: PropTypes.oneOf(["white", "g10", "g90", "g100"]),

    /**
     * CSS classes for the page element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the page element.
     */
    style: PropTypes.object
};
