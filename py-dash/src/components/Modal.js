import React from "react";
import PropTypes from "prop-types";
import { modal } from "../../../srcjs/controllers/feedback.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon modal dialog. Set `open` to True from a callback to show it; when
 * the user closes it (its close button, Escape, a click outside unless
 * `easy_close` is False, or a `Button(close_modal=True)` in it), `open`
 * becomes False. Put the actions in `footer`: `Button`s, with the primary
 * one last; a callback on a button's `n_clicks` can set `open` to False
 * when it's done.
 */
export default function Modal({
    id,
    open = false,
    title,
    label,
    children,
    footer,
    size = "md",
    easy_close = true,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, { size, preventCloseOnClickOutside: !easy_close });

    // Element handling: the shared controller in srcjs/controllers/feedback.js
    useController(ref, modal, { value: open, setProps, prop: "open" });

    return h(
        "cds-modal",
        { id, ref, class: className, style, "aria-label": title == null ? "Dialog" : undefined },
        h(
            "cds-modal-header",
            null,
            h("cds-modal-close-button", null),
            label == null ? null : h("cds-modal-label", null, label),
            title == null ? null : h("cds-modal-heading", null, title)
        ),
        h("cds-modal-body", null, children),
        footer == null ? null : h("cds-modal-footer", null, footer)
    );
}

Modal.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * Whether the modal is showing.
     */
    open: PropTypes.bool,

    /**
     * The heading.
     */
    title: PropTypes.node,

    /**
     * A label above the heading, e.g. the name of the item or task the modal
     * belongs to.
     */
    label: PropTypes.node,

    /**
     * The modal's body.
     */
    children: PropTypes.node,

    /**
     * The footer's buttons: at most three `Button`s, with the primary action
     * last. A `Button(close_modal=True)` closes the modal (e.g. "Cancel").
     */
    footer: PropTypes.node,

    /**
     * The modal's width.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Whether a click outside the modal closes it.
     */
    easy_close: PropTypes.bool,

    /**
     * CSS classes for the modal element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the modal element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
