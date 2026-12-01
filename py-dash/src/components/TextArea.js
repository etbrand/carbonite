import React from "react";
import PropTypes from "prop-types";
import { text } from "../../../srcjs/controllers/simple.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon text area, for text over several lines. `value` is updated as the
 * user types; set it from a callback to change the text. With `max_count`,
 * Carbon shows a counter and stops input at the limit.
 */
export default function TextArea({
    id,
    value = "",
    label,
    hide_label = false,
    rows = 4,
    placeholder,
    helper_text,
    max_count,
    count_by = "character",
    disabled = false,
    invalid = false,
    invalid_text,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const counted = max_count != null;

    useProperties(ref, {
        label,
        hideLabel: hide_label,
        rows,
        placeholder,
        helperText: helper_text,
        enableCounter: counted,
        maxCount: counted ? max_count : undefined,
        counterMode: counted ? count_by : undefined,
        disabled,
        invalid,
        invalidText: invalid_text
    });

    // Element handling: the shared controller in
    // srcjs/controllers/simple.js
    useController(ref, text, { value, setProps, empty: null });

    return h("cds-textarea", { id, ref, class: className, style });
}

TextArea.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The text in the text area.
     */
    value: PropTypes.string,

    /**
     * The label above the text area.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the label: it isn't shown, but still names the input
     * for screen readers, e.g. for a small input in the `Page`'s header.
     */
    hide_label: PropTypes.bool,

    /**
     * The text area's height, in lines of text.
     */
    rows: PropTypes.number,

    /**
     * Text shown while the text area is empty.
     */
    placeholder: PropTypes.string,

    /**
     * Help text below the text area.
     */
    helper_text: PropTypes.string,

    /**
     * The most characters (or words, with `count_by="word"`) allowed. Carbon
     * shows a counter, e.g. "12/200". None for no limit and no counter.
     */
    max_count: PropTypes.number,

    /**
     * What `max_count` counts: "character" or "word".
     */
    count_by: PropTypes.oneOf(["character", "word"]),

    /**
     * Whether the text area can't be edited.
     */
    disabled: PropTypes.bool,

    /**
     * Whether to show the text area as invalid, with `invalid_text` below it.
     */
    invalid: PropTypes.bool,

    /**
     * The message shown below the text area when `invalid` is true.
     */
    invalid_text: PropTypes.string,

    /**
     * CSS classes for the text area element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the text area element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
