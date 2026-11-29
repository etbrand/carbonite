import React from "react";
import PropTypes from "prop-types";
import { useProperties } from "../element.js";
import { renderIcon } from "../icon.js";
import { useMenu } from "../menu.js";

const { createElement: h, useRef } = React;

// Carbon's "overflow-menu--vertical" icon: the default, so the bundle needn't
// look it up
const VERTICAL_DOTS = {
    view_box: "0 0 32 32",
    svg: '<circle cx="16" cy="8" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="16" cy="24" r="2"/>',
    size: 16
};

/**
 * A Carbon overflow menu: an icon button (three dots) that opens a menu of
 * actions. Choosing an item sets `value` to its value and adds one to
 * `n_clicks`, as for `MenuButton`.
 */
export default function OverflowMenu({
    id,
    items = [],
    label = "Options",
    icon,
    size = "md",
    menu_alignment = "bottom-start",
    disabled = false,
    value,
    n_clicks = 0,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    useProperties(ref, { label, size, menuAlignment: menu_alignment, disabled });

    const menu = useMenu(ref, { items, label, n_clicks, setProps });

    return h(
        "cds-overflow-menu",
        {
            id,
            ref,
            class: className,
            style,
            // Carbon's newer overflow menu, which takes a cds-menu like
            // cds-menu-button does
            "enable-v12-overflowmenu": ""
        },
        renderIcon(icon ?? VERTICAL_DOTS, { slot: "icon", key: "icon" }),
        menu
    );
}

OverflowMenu.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The menu's items, as for `MenuButton`: strings, dicts with `label`,
     * `value`, `icon`, `shortcut`, `disabled` and `danger`,
     * `{"divider": True}`, or dicts with `label` and `items` (a submenu).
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
     * The button's label for screen readers, and its tooltip.
     */
    label: PropTypes.string,

    /**
     * The button's icon, from `dash_carbonite.icon()`. Defaults to vertical
     * dots ("overflow-menu--vertical").
     */
    icon: PropTypes.shape({
        view_box: PropTypes.string,
        svg: PropTypes.string,
        size: PropTypes.number
    }),

    /**
     * The button's size.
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
     * CSS classes for the overflow menu element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the overflow menu element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
