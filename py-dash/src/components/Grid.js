import React from "react";
import PropTypes from "prop-types";

// Carbon's spacing scale: steps 1-13 (as the R package's .spacing_token())
const SPACING = ["0.125rem", "0.25rem", "0.5rem", "0.75rem", "1rem", "1.5rem", "2rem", "2.5rem", "3rem", "4rem", "5rem", "6rem", "10rem"];

export function spacingToken(step) {
    const value = SPACING[step - 1];
    return value ? `var(--cds-spacing-${String(step).padStart(2, "0")}, ${value})` : undefined;
}

/**
 * Carbon's responsive grid: 4 columns on small screens, 8 on medium and 16
 * on large. Put `Column`s in it.
 */
export default function Grid({ id, children, row_gap, className, style }) {
    const rowGap = row_gap == null ? undefined : spacingToken(row_gap);

    return React.createElement(
        "div",
        {
            id,
            className: ["cds--css-grid", className].filter(Boolean).join(" "),
            style: rowGap ? { rowGap, ...style } : style
        },
        children
    );
}

Grid.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The grid's `Column`s.
     */
    children: PropTypes.node,

    /**
     * Space between rows of columns: a step of Carbon's spacing scale, 1 to
     * 13 (e.g. 5 is 1rem, 7 is 2rem).
     */
    row_gap: PropTypes.number,

    /**
     * CSS classes for the grid element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the grid element.
     */
    style: PropTypes.object
};
