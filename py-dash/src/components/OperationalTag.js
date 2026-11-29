import React from "react";
import PropTypes from "prop-types";
import { operationalTag } from "../../../srcjs/controllers/display.js";
import { tagAttributes, tagIcon } from "../tag.js";

const { useLayoutEffect, useRef } = React;

/**
 * A Carbon operational tag: a tag that acts as a button. Like `Button`, it
 * counts its clicks in `n_clicks`.
 */
export default function OperationalTag({
    id,
    label,
    type = "gray",
    size = "md",
    icon,
    disabled = false,
    n_clicks = 0,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const latest = useRef(null);
    latest.current = { n_clicks, setProps };

    // Clicks: the shared controller in srcjs/controllers/display.js. The
    // handler sees the latest count.
    useLayoutEffect(
        () =>
            operationalTag.subscribe(ref.current, () => {
                const { n_clicks: count, setProps: report } = latest.current;
                report({ n_clicks: (count ?? 0) + 1 });
            }),
        []
    );

    return React.createElement(
        "cds-operational-tag",
        // Interactive tags take their label as the `text` attribute
        { ...tagAttributes({ id, ref, type, size, disabled, className, style }), text: label },
        tagIcon(icon)
    );
}

OperationalTag.propTypes = {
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
     * Whether the tag is shown as disabled, and can't be clicked.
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
     * The number of times the tag has been clicked.
     */
    n_clicks: PropTypes.number,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
