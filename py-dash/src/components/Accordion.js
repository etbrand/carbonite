import React from "react";
import PropTypes from "prop-types";

const { createElement: h } = React;

/**
 * A Carbon accordion: a list of `AccordionItem`s, each with a title that
 * opens and closes its content.
 */
export default function Accordion({ id, children, size = "md", align = "end", flush = false, className, style }) {
    // Carbon passes size, alignment and flush on to the items itself
    return h(
        "cds-accordion",
        {
            id,
            class: className,
            style,
            size,
            alignment: align,
            // React 18 sets custom elements' attributes as given: pass boolean
            // attributes only when true
            isflush: flush ? "" : undefined
        },
        children
    );
}

Accordion.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The `AccordionItem`s.
     */
    children: PropTypes.node,

    /**
     * The items' height: "sm", "md" or "lg".
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Which side of the title the chevron is on: "end" or "start".
     */
    align: PropTypes.oneOf(["end", "start"]),

    /**
     * Whether to drop the side padding, so the titles line up with content
     * outside the accordion.
     */
    flush: PropTypes.bool,

    /**
     * CSS classes for the accordion element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the accordion element.
     */
    style: PropTypes.object
};
