import React from "react";
import PropTypes from "prop-types";
import { useEvent, useProperties } from "../element.js";
import { renderIcon } from "../icon.js";
import { internalUrl, isBrowserClick, isCurrent, navigate, useLocation } from "../navigation.js";

const { createElement: h, useRef } = React;

// Carbon's lg breakpoint: below it the side nav is an overlay
const OVERLAY = "(max-width: 65.98rem)";

/**
 * A link in a `SideNav`. It's highlighted while its page is shown, and moves
 * between pages without reloading, like `dcc.Link`: use it with Dash Pages,
 * or with a `dcc.Location` callback.
 */
export default function NavItem({ id, children, href, icon, target, className, style }) {
    const ref = useRef(null);

    // Re-render on navigation, to update `active`
    useLocation();

    useProperties(ref, { active: isCurrent(href) });

    useEvent(ref, "click", event => {
        const url = internalUrl(href);

        if (!url || isBrowserClick(event, target)) {
            return;
        }

        event.preventDefault();
        navigate(url);

        // On small screens the nav covers the page: close it
        const nav = ref.current.closest("cds-side-nav");
        if (nav && window.matchMedia(OVERLAY).matches) {
            nav.expanded = false;
        }
    });

    // href and target as attributes, which Carbon reads into its properties:
    // it doesn't reflect them back, and the attributes are handy for CSS and
    // tests (cds-side-nav-link[href="/sales"])
    return h(
        "cds-side-nav-link",
        { id, ref, href, target, class: className, style },
        // Carbon shows the title icon before the label, and alone in a rail
        renderIcon(icon, { slot: "title-icon" }),
        children
    );
}

NavItem.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The link's label.
     */
    children: PropTypes.node,

    /**
     * Where the link goes: a path in the app, like "/sales" (with Dash
     * Pages, a page's `relative_path`), "#section", or another site's URL
     * (which loads normally).
     */
    href: PropTypes.string.isRequired,

    /**
     * An icon before the label, from `dash_carbonite.icon()`, e.g.
     * `icon=dc.icon("report")`. In a rail (`SideNav(rail=True)`) the icons
     * are all that shows until the nav expands, so give every item one.
     */
    icon: PropTypes.shape({
        view_box: PropTypes.string.isRequired,
        svg: PropTypes.string.isRequired,
        size: PropTypes.number
    }),

    /**
     * Where to open the link, as for `<a target>`, e.g. "_blank" for a new
     * tab.
     */
    target: PropTypes.string,

    /**
     * CSS classes for the link element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the link element.
     */
    style: PropTypes.object
};
