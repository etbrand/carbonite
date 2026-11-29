import React from "react";
import PropTypes from "prop-types";
import { notification } from "../../../srcjs/controllers/feedback.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon inline notification: a message banner in the page, such as a
 * form's errors or the result of an action. When the user closes it, `open`
 * becomes False; set `open` to True from a callback to show it again.
 */
export default function InlineNotification({
    id,
    title,
    subtitle,
    kind = "info",
    close_button = true,
    low_contrast = false,
    open = true,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, { kind, hideCloseButton: !close_button, lowContrast: low_contrast });

    // Element handling: the shared controller in srcjs/controllers/feedback.js
    useController(ref, notification, { value: open, setProps, prop: "open" });

    return h(
        "cds-inline-notification",
        { id, ref, class: className, style },
        h("span", { slot: "title" }, title),
        subtitle == null ? null : h("span", { slot: "subtitle" }, subtitle)
    );
}

InlineNotification.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The message's title, in bold.
     */
    title: PropTypes.node,

    /**
     * The message's text, after the title.
     */
    subtitle: PropTypes.node,

    /**
     * The kind of message, which sets its colour and icon.
     */
    kind: PropTypes.oneOf(["info", "success", "warning", "error"]),

    /**
     * Whether it has a close button.
     */
    close_button: PropTypes.bool,

    /**
     * Whether to use Carbon's low-contrast style.
     */
    low_contrast: PropTypes.bool,

    /**
     * Whether it's showing.
     */
    open: PropTypes.bool,

    /**
     * CSS classes for the notification element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the notification element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
