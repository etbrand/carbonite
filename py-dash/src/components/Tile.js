import React from "react";
import PropTypes from "prop-types";
import { afterNavigate, isBrowserClick } from "../../../srcjs/controllers/nav.js";
import { useEvent } from "../element.js";
import { internalUrl, navigate } from "../navigation.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon tile: a container that groups related content on a layer-colored
 * background. With `href`, the whole tile is a link (Carbon's clickable
 * tile); a link within the app moves there without reloading, like
 * `dcc.Link`.
 */
export default function Tile({ id, children, href, target, className, style }) {
    const ref = useRef(null);

    useEvent(ref, href ? "click" : null, event => {
        const url = internalUrl(href);

        if (!url || isBrowserClick(event, target)) {
            return;
        }
        event.preventDefault();
        navigate(url);
        afterNavigate(ref.current);
    });

    // `class`, not `className`: React 18 passes props to custom elements as
    // attributes under their own names
    return href
        ? h("cds-clickable-tile", { id, ref, href, target, class: className, style }, children)
        : h("cds-tile", { id, ref, class: className, style }, children);
}

Tile.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The tile's content.
     */
    children: PropTypes.node,

    /**
     * Makes the whole tile a link to this URL: a path in the app (moved to
     * without reloading, like `dcc.Link`) or another site.
     */
    href: PropTypes.string,

    /**
     * Where to open `href`, as for `<a target>`, e.g. "_blank" for a new tab.
     */
    target: PropTypes.string,

    /**
     * CSS classes for the tile element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the tile element.
     */
    style: PropTypes.object
};
