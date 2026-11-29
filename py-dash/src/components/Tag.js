import React from "react";
import PropTypes from "prop-types";
import { tagAttributes, tagIcon } from "../tag.js";

/**
 * A Carbon tag: a small label for categorising or describing something.
 * For tags the user can select, dismiss or click, see `SelectableTag`,
 * `DismissibleTag` and `OperationalTag`.
 */
export default function Tag({ id, children, type = "gray", size = "md", icon, disabled = false, className, style }) {
    return React.createElement(
        "cds-tag",
        tagAttributes({ id, type, size, disabled, className, style }),
        tagIcon(icon),
        children
    );
}

Tag.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The tag's label.
     */
    children: PropTypes.node,

    /**
     * The tag's colour.
     */
    type: PropTypes.oneOf([
        "gray",
        "cool-gray",
        "warm-gray",
        "red",
        "magenta",
        "purple",
        "blue",
        "cyan",
        "teal",
        "green",
        "high-contrast",
        "outline"
    ]),

    /**
     * The tag's height: "sm", "md" or "lg". Carbon shows the icon only on md
     * and lg tags.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * An icon before the label, from `dash_carbonite.icon()`.
     */
    icon: PropTypes.shape({
        view_box: PropTypes.string.isRequired,
        svg: PropTypes.string.isRequired,
        size: PropTypes.number
    }),

    /**
     * Whether the tag is shown as disabled.
     */
    disabled: PropTypes.bool,

    /**
     * CSS classes for the tag element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the tag element.
     */
    style: PropTypes.object,
};
