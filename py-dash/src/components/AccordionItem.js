import React from "react";
import PropTypes from "prop-types";
import { accordionItem } from "../../../srcjs/controllers/display.js";
import { useController } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * An item of an `Accordion`: a title that opens and closes its content.
 * `open` follows the user's clicks; set it from a callback to open or close
 * the item.
 */
export default function AccordionItem({ id, title, children, open = false, disabled = false, className, style, setProps }) {
    const ref = useRef(null);

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, accordionItem, { value: open, setProps, empty: false, prop: "open" });

    return h(
        "cds-accordion-item",
        {
            id,
            ref,
            class: className,
            style,
            // React 18 sets custom elements' attributes as given: pass boolean
            // attributes only when true
            disabled: disabled ? "" : undefined
        },
        // The title goes in Carbon's `title` slot rather than the `title`
        // attribute: on an element, `title` is also the browser's hover
        // tooltip, which would then appear over the whole item
        h("span", { slot: "title" }, title),
        children
    );
}

AccordionItem.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The item's title, which opens and closes it.
     */
    title: PropTypes.node,

    /**
     * The item's content, shown while it's open.
     */
    children: PropTypes.node,

    /**
     * Whether the item is open.
     */
    open: PropTypes.bool,

    /**
     * Whether the item can't be opened or closed.
     */
    disabled: PropTypes.bool,

    /**
     * CSS classes for the item element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the item element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
