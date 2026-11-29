import React from "react";
import PropTypes from "prop-types";

const { createElement: h } = React;

/**
 * Carbon's side navigation: a list of `NavItem`s. Give it to `Page(sidebar=)`:
 * on large screens it's always shown, left of the content; on smaller ones
 * the header's menu button opens it over the page. With `rail=True` it's a
 * narrow strip of the items' icons at every screen size, expanding over the
 * page on hover or keyboard focus.
 */
export default function SideNav({ id, children, rail = false, className, style }) {
    return h(
        "cds-side-nav",
        {
            id,
            class: className,
            style,
            "aria-label": "Side navigation",
            // An attribute, so the shared page CSS (srcjs/carbonite.scss) can lay
            // the page out for a rail
            "collapse-mode": rail ? "rail" : undefined
        },
        h("cds-side-nav-items", null, children)
    );
}

SideNav.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The `NavItem`s.
     */
    children: PropTypes.node,

    /**
     * Whether to collapse the nav to a narrow rail showing only the items'
     * icons; it expands over the page on hover or keyboard focus. Give
     * every `NavItem` an `icon`.
     */
    rail: PropTypes.bool,

    /**
     * CSS classes for the side navigation element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the side navigation element.
     */
    style: PropTypes.object
};
