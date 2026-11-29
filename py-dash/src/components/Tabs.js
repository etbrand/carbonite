import React from "react";
import PropTypes from "prop-types";
import { tabs as tabsController } from "../../../srcjs/controllers/display.js";
import { useController } from "../element.js";

const { createElement: h, useId, useLayoutEffect, useRef } = React;

/**
 * Carbon tabs: a row of tabs, one per entry of `tabs`, each showing its
 * panel: the child at the same position. `value` is the selected tab's
 * value; set it from a callback to select a tab. Without children, it's just
 * the row of tabs: use `value` in a callback to show what you like.
 */
export default function Tabs({ id, tabs = [], value, children, className, style, setProps }) {
    const ref = useRef(null);
    const generated = useId();
    const prefix = id ?? `tabs${generated.replace(/:/g, "")}`;
    const panels = React.Children.toArray(children);
    const firstEnabled = tabs.find(tab => !tab.disabled)?.value ?? null;

    // Like the R package's carbon_tabs(): with no `value`, the first enabled
    // tab is selected, and Dash is told so
    useLayoutEffect(() => {
        if (value == null && firstEnabled != null) {
            setProps?.({ value: firstEnabled });
        }
    }, [value, firstEnabled]);

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, tabsController, { value: value ?? firstEnabled, setProps });

    return h(
        React.Fragment,
        null,
        h(
            "cds-tabs",
            { id, ref, class: className, style },
            tabs.map((tab, i) =>
                h(
                    "cds-tab",
                    {
                        key: `tab-${tab.value}`,
                        id: `${prefix}-tab-${i}`,
                        value: tab.value,
                        // Carbon shows this panel while the tab is selected
                        target: i < panels.length ? `${prefix}-panel-${i}` : undefined,
                        // React 18 sets custom elements' attributes as given:
                        // pass boolean attributes only when true
                        disabled: tab.disabled ? "" : undefined
                    },
                    tab.label
                )
            )
        ),
        panels.map((panel, i) =>
            h(
                "div",
                {
                    key: `panel-${tabs[i]?.value ?? i}`,
                    id: `${prefix}-panel-${i}`,
                    role: "tabpanel",
                    "aria-labelledby": `${prefix}-tab-${i}`,
                    className: "carbonite-tab-panel",
                    // Carbon shows the selected tab's panel; start with the
                    // others hidden, so they don't flash
                    hidden: tabs[i]?.value !== (value ?? firstEnabled)
                },
                panel
            )
        )
    );
}

Tabs.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The tabs, in order: dicts with `label`, `value` (unique) and optionally
     * `disabled`.
     */
    tabs: PropTypes.arrayOf(
        PropTypes.shape({
            label: PropTypes.node,
            value: PropTypes.string.isRequired,
            disabled: PropTypes.bool
        })
    ),

    /**
     * The selected tab's value. Defaults to the first enabled tab.
     */
    value: PropTypes.string,

    /**
     * The tabs' panels, in the same order as `tabs`: each is shown while its
     * tab is selected.
     */
    children: PropTypes.node,

    /**
     * CSS classes for the tabs element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the tabs element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
