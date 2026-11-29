import React from "react";
import PropTypes from "prop-types";
import { button } from "../../../srcjs/controllers/simple.js";
import { useProperties } from "../element.js";
import { renderIcon } from "../icon.js";

/**
 * A Carbon button. Like `html.Button`, it counts its clicks in `n_clicks`:
 * use `Input(id, "n_clicks")` to run a callback when it's clicked.
 * `icon` (from `dash_carbonite.icon()`) adds an icon after the label.
 */
export default function Button({
    id,
    children,
    icon,
    close_modal = false,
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

    // Clicks (not while disabled): the shared controller in
    // srcjs/controllers/simple.js. The handler sees the latest count.
    const latest = React.useRef(null);
    latest.current = { n_clicks, setProps };
    React.useLayoutEffect(
        () =>
            button.subscribe(ref.current, () => {
                const { n_clicks: count, setProps: report } = latest.current;
                report({ n_clicks: (count ?? 0) + 1 });
            }),
        []
    );

    // `class`, not `className`: React 18 passes props to custom elements as
    // attributes under their own names
    return React.createElement(
        "cds-button",
        // Carbon closes the Modal a `data-modal-close` element is in
        { id, ref, class: className, style, "data-modal-close": close_modal ? "" : undefined },
        children,
        // Carbon shows an icon after the label
        renderIcon(icon, { slot: "icon", key: "icon" })
    );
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
     * An icon shown after the label, from `dash_carbonite.icon()`.
     */
    icon: PropTypes.shape({
        view_box: PropTypes.string,
        svg: PropTypes.string,
        size: PropTypes.number
    }),

    /**
     * Whether clicking it closes the `Modal` it's in (e.g. a "Cancel"
     * button), without a callback.
     */
    close_modal: PropTypes.bool,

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
