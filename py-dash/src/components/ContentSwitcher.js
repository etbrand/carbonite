import React from "react";
import PropTypes from "prop-types";
import { contentSwitcher } from "../../../srcjs/controllers/display.js";
import { renderIcon } from "../icon.js";
import { useController, useProperties } from "../element.js";

const { createElement: h, useId, useLayoutEffect, useRef } = React;

/**
 * A Carbon content switcher: a row of options, one per entry of `options`,
 * each showing its panel: the child at the same position. `value` is the
 * selected option's value; set it from a callback to select one. Without
 * children, it's just the row: use `value` in a callback to show what you
 * like. Give every option an `icon` (from `dash_carbonite.icon()`) for an
 * icon-only switcher, whose labels become tooltips.
 */
export default function ContentSwitcher({
    id,
    options = [],
    value,
    size = "md",
    low_contrast = false,
    children,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);
    const generated = useId();
    const prefix = id ?? `switcher${generated.replace(/:/g, "")}`;
    const panels = React.Children.toArray(children);
    const enabled = options.filter(option => !option.disabled);
    const selected = value ?? enabled[0]?.value ?? null;

    // Carbon selects by position among the enabled options when it first
    // renders, overriding `value`: start it at Dash's value. Later changes
    // go through the controller, which also moves the divider Carbon hides
    // next to the selected option, so the markup keeps the first selection.
    const initial = useRef({
        value: selected,
        index: Math.max(0, enabled.findIndex(option => option.value === selected))
    }).current;

    // Like the R package's carbon_content_switcher(): with no `value`, the
    // first enabled option is selected, and Dash is told so
    useLayoutEffect(() => {
        if (value == null && selected != null) {
            setProps?.({ value: selected });
        }
    }, [value, selected]);

    useProperties(ref, { size, lowContrast: low_contrast });

    // Element handling: the shared controller in srcjs/controllers/display.js
    useController(ref, contentSwitcher, { value: selected, setProps });

    const iconOnly = options.length > 0 && options.every(option => option.icon != null);

    return h(
        React.Fragment,
        null,
        h(
            "cds-content-switcher",
            { id, ref, class: className, style, value: initial.value ?? undefined, "selected-index": String(initial.index) },
            options.map((option, i) =>
                h(
                    "cds-content-switcher-item",
                    {
                        key: `item-${option.value}`,
                        value: option.value,
                        // Carbon shows this panel while the option is selected
                        target: i < panels.length ? `${prefix}-panel-${i}` : undefined,
                        // React 18 sets custom elements' attributes as given:
                        // pass boolean attributes only when true
                        selected: option.value === initial.value ? "" : undefined,
                        disabled: option.disabled ? "" : undefined,
                        icon: iconOnly ? "" : undefined
                    },
                    iconOnly
                        ? [renderIcon(option.icon, { key: "icon" }), h("span", { key: "label", slot: "tooltip-content" }, option.label)]
                        : // In an element, so carbonite.scss can grey out a
                          // disabled option: Carbon only styles a slotted <p>
                          h("span", { className: "carbonite-switch-label" }, option.label)
                )
            )
        ),
        panels.map((panel, i) =>
            h(
                "div",
                {
                    key: `panel-${options[i]?.value ?? i}`,
                    id: `${prefix}-panel-${i}`,
                    role: "tabpanel",
                    className: "carbonite-switcher-panel",
                    // Carbon shows the selected option's panel; start with the
                    // others hidden, so they don't flash
                    hidden: options[i]?.value !== selected
                },
                panel
            )
        )
    );
}

ContentSwitcher.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The options, in order: dicts with `label`, `value` (unique), and
     * optionally `disabled` and `icon` (from `dash_carbonite.icon()`; give
     * every option one, or none).
     */
    options: PropTypes.arrayOf(
        PropTypes.shape({
            label: PropTypes.node,
            value: PropTypes.string.isRequired,
            disabled: PropTypes.bool,
            icon: PropTypes.shape({
                view_box: PropTypes.string,
                svg: PropTypes.string,
                size: PropTypes.number
            })
        })
    ),

    /**
     * The selected option's value. Defaults to the first enabled option.
     */
    value: PropTypes.string,

    /**
     * The switcher's height.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Whether to use Carbon's low-contrast style.
     */
    low_contrast: PropTypes.bool,

    /**
     * The options' panels, in the same order as `options`: each is shown
     * while its option is selected.
     */
    children: PropTypes.node,

    /**
     * CSS classes for the content switcher element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the content switcher element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
