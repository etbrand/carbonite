import React from "react";
import PropTypes from "prop-types";
import { expandableTile } from "../../../srcjs/controllers/display.js";
import { useController } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon expandable tile: it always shows `summary`, and reveals its
 * children when the user expands it. `expanded` follows the user's clicks;
 * set it from a callback to expand or collapse the tile.
 */
export default function ExpandableTile({
    id,
    summary,
    children,
    expanded = false,
    interactive = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, expandableTile, { value: expanded, setProps, empty: false, prop: "expanded" });

    return h(
        "cds-expandable-tile",
        {
            id,
            ref,
            class: className,
            style,
            // React 18 sets custom elements' attributes as given: pass boolean
            // attributes only when true
            "with-interactive": interactive ? "" : undefined
        },
        h("cds-tile-above-the-fold-content", { slot: "above-the-fold-content" }, summary),
        h("cds-tile-below-the-fold-content", null, children)
    );
}

ExpandableTile.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * Content that's always shown (Carbon's "above the fold").
     */
    summary: PropTypes.node,

    /**
     * Content shown when the tile is expanded.
     */
    children: PropTypes.node,

    /**
     * Whether the tile is expanded.
     */
    expanded: PropTypes.bool,

    /**
     * Set to True when the tile contains inputs, links or buttons: only the
     * chevron button then expands and collapses the tile, so clicking those
     * elements doesn't toggle it.
     */
    interactive: PropTypes.bool,

    /**
     * CSS classes for the tile element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the tile element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
