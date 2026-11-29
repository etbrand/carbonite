import React from "react";
import PropTypes from "prop-types";
import { progressIndicator } from "../../../srcjs/controllers/feedback.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon progress indicator: the steps of a task, such as a multi-page
 * form, showing which are done. `current` is the current step's index,
 * from 0; set it from a callback to move on. With `clickable`, the user can
 * click a step to go to it, which updates `current`.
 */
export default function ProgressIndicator({
    id,
    steps = [],
    current = 0,
    vertical = false,
    space_equally = false,
    clickable = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    // Carbon makes steps clickable when the indicator is created
    const clickableAtStart = useRef(clickable).current;

    useProperties(ref, { vertical, spaceEqually: space_equally });

    // Element handling: the shared controller in srcjs/controllers/feedback.js
    useController(ref, progressIndicator, { value: current, setProps, prop: "current" });

    return h(
        "cds-progress-indicator",
        { id, ref, class: className, style, "data-clickable": clickableAtStart ? "" : undefined },
        steps.map((entry, i) => {
            const step = entry !== null && typeof entry === "object" ? entry : { label: String(entry) };
            return h("cds-progress-step", {
                key: i,
                label: step.label,
                // The step icon's accessible name
                description: step.label,
                "secondary-label": step.secondary_label,
                // React 18 sets custom elements' attributes as given: pass
                // boolean attributes only when true
                invalid: step.invalid ? "" : undefined,
                disabled: step.disabled ? "" : undefined
            });
        })
    );
}

ProgressIndicator.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The steps, in order: strings (their labels), or dicts with `label`, and
     * optionally `secondary_label` (e.g. "Optional"), `invalid` and
     * `disabled`.
     */
    steps: PropTypes.arrayOf(
        PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.shape({
                label: PropTypes.string,
                secondary_label: PropTypes.string,
                invalid: PropTypes.bool,
                disabled: PropTypes.bool
            })
        ])
    ),

    /**
     * The current step's index, from 0. The steps before it show as done.
     */
    current: PropTypes.number,

    /**
     * Whether to list the steps top to bottom.
     */
    vertical: PropTypes.bool,

    /**
     * Whether to give every step the same width.
     */
    space_equally: PropTypes.bool,

    /**
     * Whether the user can click a step to make it current. Set when the
     * indicator is created.
     */
    clickable: PropTypes.bool,

    /**
     * CSS classes for the progress indicator element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the progress indicator element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
