import React from "react";
import PropTypes from "prop-types";
import { dismissibleTag } from "../../../srcjs/controllers/display.js";
import { useController } from "../element.js";
import { tagAttributes, tagIcon } from "../tag.js";

const { useRef } = React;

/**
 * A Carbon dismissible tag: it has a close button. `dismissed` becomes True
 * when the user closes it; set it back to False from a callback to show the
 * tag again.
 */
export default function DismissibleTag({
    id,
    label,
    type = "gray",
    size = "md",
    icon,
    disabled = false,
    dismissed = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, dismissibleTag, { value: dismissed, setProps, empty: false, prop: "dismissed" });

    return React.createElement(
        "cds-dismissible-tag",
        // Interactive tags take their label as the `text` attribute
        { ...tagAttributes({ id, ref, type, size, disabled, className, style }), text: label },
        tagIcon(icon)
    );
}

DismissibleTag.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The tag's label.
     */
    label: PropTypes.string,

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
     * Whether the tag is shown as disabled, and can't be dismissed.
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

    /**
     * Whether the user has dismissed (closed) the tag.
     */
    dismissed: PropTypes.bool,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
