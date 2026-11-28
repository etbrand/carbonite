import React from "react";
import PropTypes from "prop-types";
import { useEvent, useProperties } from "../element.js";

/**
 * A Carbon button. Like `html.Button`, it counts its clicks in `n_clicks`:
 * use `Input(id, "n_clicks")` to run a callback when it's clicked.
 */
export default function Button({
    id,
    children,
    kind = "primary",
    size = "md",
    disabled = false,
    n_clicks = 0,
    className,
    style,
    setProps
}) {
    const ref = React.useRef(null);

    useProperties(ref, { kind, size, disabled });

    useEvent(ref, "click", () => {
        // Carbon already stops clicks on a disabled button
        if (!disabled) {
            setProps({ n_clicks: n_clicks + 1 });
        }
    });

    // `class`, not `className`: React 18 passes props to custom elements as
    // attributes under their own names
    return React.createElement("cds-button", { id, ref, class: className, style }, children);
}

Button.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The button's label.
     */
    children: PropTypes.node,

    /**
     * Carbon's button style.
     */
    kind: PropTypes.oneOf([
        "primary",
        "secondary",
        "tertiary",
        "ghost",
        "danger",
        "danger-tertiary",
        "danger-ghost"
    ]),

    /**
     * The button's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg", "xl", "2xl"]),

    /**
     * Whether the button can't be clicked.
     */
    disabled: PropTypes.bool,

    /**
     * The number of times the button has been clicked.
     */
    n_clicks: PropTypes.number,

    /**
     * CSS classes for the button element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the button element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
