import React from "react";
import PropTypes from "prop-types";
import { renderIcon } from "../icon.js";

/**
 * One of Carbon's icons, as an inline SVG: `Icon(icon=dc.icon("home"))`.
 * Decorative unless it has a `title`, which screen readers then announce.
 */
export default function Icon({ id, icon, title, className, style }) {
    if (!icon) {
        return null;
    }

    return React.createElement(
        React.Fragment,
        null,
        renderIcon(icon, { id, style, className: ["carbon-icon", className].filter(Boolean).join(" ") }, title)
    );
}

Icon.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The icon, from `dash_carbonite.icon()`, e.g. `dc.icon("home", size=20)`.
     */
    icon: PropTypes.shape({
        view_box: PropTypes.string.isRequired,
        svg: PropTypes.string.isRequired,
        size: PropTypes.number
    }),

    /**
     * A description for screen readers (and a hover tooltip). Without one,
     * the icon is decorative and hidden from them.
     */
    title: PropTypes.string,

    /**
     * CSS classes for the SVG element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the SVG element.
     */
    style: PropTypes.object
};
