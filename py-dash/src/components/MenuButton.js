import React from "react";
import PropTypes from "prop-types";
import { useProperties } from "../element.js";
import { useMenu } from "../menu.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon menu button: a button that opens a menu of actions. Choosing an
 * item sets `value` to its value and adds one to `n_clicks`: use
 * `Input(id, "n_clicks")` with `State(id, "value")` to run a callback every
 * time an item is chosen, even the same one twice.
 */
export default function MenuButton({
    id,
    label,
    items = [],
    kind = "primary",
    size = "lg",
    menu_alignment = "bottom",
    disabled = false,
    value,
    n_clicks = 0,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, { label, kind, size, menuAlignment: menu_alignment, disabled });

    const menu = useMenu(ref, { items, label, n_clicks, setProps });

    return h("cds-menu-button", { id, ref, class: className, style }, menu);
}

MenuButton.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The button's label.
     */
    label: PropTypes.string,

    /**
     * The menu's items, in order: a string (its label and value); a dict
     * with `label`, `value` (any type; defaults to the label), and optionally
     * `icon` (from `dash_carbonite.icon()`), `shortcut` (text shown at the
     * right, e.g. "Ctrl+C"), `disabled` and `danger` (a destructive action);
     * `{"divider": True}`, a line between groups; or a dict with `label` and
     * `items`, a submenu.
     */
    items: PropTypes.arrayOf(
        PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.number,
            PropTypes.shape({
                label: PropTypes.string,
                value: PropTypes.any,
                icon: PropTypes.shape({
                    view_box: PropTypes.string,
                    svg: PropTypes.string,
                    size: PropTypes.number
                }),
                shortcut: PropTypes.string,
                disabled: PropTypes.bool,
                danger: PropTypes.bool,
                divider: PropTypes.bool,
                items: PropTypes.array
            })
        ])
    ),

    /**
     * Carbon's button style.
     */
    kind: PropTypes.oneOf(["primary", "tertiary", "ghost"]),

    /**
     * The button's height.
     */
    size: PropTypes.oneOf(["xs", "sm", "md", "lg"]),

    /**
     * Where the menu opens, relative to the button.
     */
    menu_alignment: PropTypes.oneOf(["bottom", "bottom-start", "bottom-end", "top", "top-start", "top-end"]),

    /**
     * Whether the button can't be clicked.
     */
    disabled: PropTypes.bool,

    /**
     * The value of the item chosen last, or None before the first choice.
     */
    value: PropTypes.any,

    /**
     * The number of times an item has been chosen.
     */
    n_clicks: PropTypes.number,

    /**
     * CSS classes for the menu button element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the menu button element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
