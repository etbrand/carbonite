import React from "react";
import PropTypes from "prop-types";
import { slider, sliderOnRelease } from "../../../srcjs/controllers/pickers.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon slider, with a number box. `value` is a number, or `[start, end]`
 * for a range slider with two handles (whether it's a range is set by the
 * first `value`). Like `dcc.Slider`, it reports a drag when the handle is
 * let go; `updatemode="drag"` reports every step.
 */
export default function Slider({
    id,
    value,
    min = 0,
    max = 100,
    step = 1,
    label,
    hide_text_input = false,
    min_label,
    max_label,
    disabled = false,
    updatemode = "mouseup",
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    // Carbon builds the second handle when the element is created
    const range = useRef(Array.isArray(value)).current;
    const current = value ?? (range ? [min, max] : min);
    const end = range ? [].concat(current)[1] : undefined;

    // The limits first (useController writes the value after), so a new value
    // outside the old limits isn't clamped
    useProperties(ref, {
        min,
        max,
        step,
        labelText: label,
        hideTextInput: hide_text_input,
        minLabel: min_label,
        maxLabel: max_label,
        disabled
    });

    // Element handling: the shared controller in srcjs/controllers/pickers.js
    useController(ref, updatemode === "drag" ? slider : sliderOnRelease, { value: current, setProps });

    const box = attributes => h("cds-slider-input", { type: "number", ...attributes });
    const named = suffix => [label, suffix].filter(Boolean).join(" ") || undefined;

    return h(
        "cds-slider",
        {
            id,
            ref,
            class: className,
            style,
            // Carbon's two-handle mode
            "value-upper": range ? String(end ?? max) : undefined
        },
        range
            ? [
                  // Carbon takes the start's number box in the `lower-input`
                  // slot, and recognises the end's by the id "upper"
                  box({ key: "lower", slot: "lower-input", "aria-label": named("start") }),
                  box({ key: "upper", id: "upper", "aria-label": named("end") })
              ]
            : box({ "aria-label": named() })
    );
}

Slider.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The slider's number, or `[start, end]` for a range slider. Defaults to
     * `min` (`[min, max]` for a range).
     */
    value: PropTypes.oneOfType([PropTypes.number, PropTypes.arrayOf(PropTypes.number)]),

    /**
     * The smallest number.
     */
    min: PropTypes.number,

    /**
     * The largest number.
     */
    max: PropTypes.number,

    /**
     * The step between numbers.
     */
    step: PropTypes.number,

    /**
     * The slider's label.
     */
    label: PropTypes.string,

    /**
     * Whether to hide the number box.
     */
    hide_text_input: PropTypes.bool,

    /**
     * Text shown at the start of the track, instead of `min`.
     */
    min_label: PropTypes.string,

    /**
     * Text shown at the end of the track, instead of `max`.
     */
    max_label: PropTypes.string,

    /**
     * Whether the slider can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * When a drag is reported: "mouseup" (when the handle is let go) or
     * "drag" (every step).
     */
    updatemode: PropTypes.oneOf(["mouseup", "drag"]),

    /**
     * CSS classes for the slider element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the slider element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
