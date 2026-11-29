import React from "react";
import PropTypes from "prop-types";
import { timePicker } from "../../../srcjs/controllers/pickers.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useLayoutEffect, useRef } = React;

const INVALID_TEXT = {
    12: "Enter a time like 9:30, then choose AM or PM.",
    24: "Enter a 24-hour time like 14:30."
};

/**
 * A Carbon time picker: a box for the time, with AM/PM on a 12-hour clock.
 * `value` is the time as a 24-hour "HH:MM" string (on either clock), or None
 * while the box is empty or doesn't hold a valid time. A time that isn't
 * valid is marked when the user leaves the box.
 */
export default function TimePicker({
    id,
    value = null,
    clock = "12",
    label = "Select a time",
    size = "md",
    placeholder = "hh:mm",
    invalid_text,
    disabled = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    // The AM/PM select is built with the element
    const twelve = useRef(clock !== "24").current;

    useProperties(ref, {
        labelText: label,
        size,
        placeholder,
        invalidText: invalid_text ?? INVALID_TEXT[twelve ? 12 : 24],
        // Carbon's default pattern is the 12-hour one
        pattern: twelve ? undefined : "([01]?[0-9]|2[0-3]):[0-5][0-9]"
    });

    // Disabling the picker disables AM/PM too
    useLayoutEffect(() => {
        timePicker.setDisabled(ref.current, disabled);
    }, [disabled]);

    // Element handling (parsing the text, AM/PM, marking a bad time): the
    // shared controller in srcjs/controllers/pickers.js
    useController(ref, timePicker, { value, setProps });

    return h(
        "cds-time-picker",
        { id, ref, class: className, style, "data-clock": twelve ? "12" : "24" },
        twelve
            ? h(
                  "cds-time-picker-select",
                  { "aria-label": "AM or PM", size, value: "AM" },
                  h("cds-select-item", { value: "AM" }, "AM"),
                  h("cds-select-item", { value: "PM" }, "PM")
              )
            : null
    );
}

TimePicker.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The time as a 24-hour "HH:MM" string, or None.
     */
    value: PropTypes.string,

    /**
     * "12" for a 12-hour clock with AM/PM, "24" for a 24-hour clock. Set
     * when the picker is created.
     */
    clock: PropTypes.oneOf(["12", "24"]),

    /**
     * The picker's label.
     */
    label: PropTypes.string,

    /**
     * The picker's height.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Text shown in the empty box.
     */
    placeholder: PropTypes.string,

    /**
     * The message shown under a time that isn't valid. Defaults to an
     * example for the clock.
     */
    invalid_text: PropTypes.string,

    /**
     * Whether the picker can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * CSS classes for the time picker element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the time picker element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
