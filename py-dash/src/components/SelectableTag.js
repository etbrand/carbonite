import React from "react";
import PropTypes from "prop-types";
import { selectableTag } from "../../../srcjs/controllers/display.js";
import { useController } from "../element.js";
import { tagAttributes, tagIcon } from "../tag.js";

const { useRef } = React;

/**
 * A Carbon selectable tag: the user selects and deselects it, like a
 * toggle. `selected` follows their clicks; set it from a callback too.
 */
export default function SelectableTag({ id, label, selected = false, size = "md", icon, disabled = false, className, style, setProps }) {
    const ref = useRef(null);

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, selectableTag, { value: selected, setProps, empty: false, prop: "selected" });

    return React.createElement(
        "cds-selectable-tag",
        // Interactive tags take their label as the `text` attribute
        { ...tagAttributes({ id, ref, size, disabled, className, style }), text: label },
        tagIcon(icon)
    );
}

SelectableTag.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The tag's label.
     */
    label: PropTypes.string,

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
     * Whether the tag is shown as disabled, and can't be selected.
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
     * Whether the tag is selected.
     */
    selected: PropTypes.bool,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
