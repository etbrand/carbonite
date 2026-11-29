import React from "react";
import PropTypes from "prop-types";

// The grid's columns at each breakpoint (as the R package's carbon_column())
const MAX_WIDTHS = { sm: 4, md: 8, lg: 16, xlg: 16, max: 16 };

// Carbon's column classes for `width`: a number (that many columns at every
// breakpoint, up to the grid's width there) or {breakpoint: columns}
export function columnClasses(width) {
    if (width == null) {
        return [];
    }

    const widths =
        typeof width === "number"
            ? Object.fromEntries(Object.entries(MAX_WIDTHS).map(([bp, max]) => [bp, Math.min(width, max)]))
            : width;

    return Object.entries(widths)
        .filter(([bp]) => bp in MAX_WIDTHS)
        .map(([bp, columns]) => `cds--${bp}:col-span-${Math.min(columns, MAX_WIDTHS[bp])}`);
}

/**
 * A column of a `Grid`, spanning `width` of its columns.
 */
export default function Column({ id, children, width, className, style }) {
    return React.createElement(
        "div",
        {
            id,
            className: ["cds--css-grid-column", ...columnClasses(width), className].filter(Boolean).join(" "),
            style
        },
        children
    );
}

Column.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The column's content.
     */
    children: PropTypes.node,

    /**
     * How many grid columns it spans: a number, the same at every breakpoint
     * (up to the grid's 4 columns on small screens, 8 on medium, 16 on large),
     * or a dict by breakpoint, e.g. `{"sm": 4, "md": 4, "lg": 8}` (breakpoints
     * sm, md, lg, xlg and max). Without one, Carbon's default.
     */
    width: PropTypes.oneOfType([PropTypes.number, PropTypes.objectOf(PropTypes.number)]),

    /**
     * CSS classes for the column element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the column element.
     */
    style: PropTypes.object
};
