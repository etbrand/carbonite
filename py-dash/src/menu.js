// Shared by MenuButton and OverflowMenu: the menu's items, and reporting the
// chosen one.
//
// `items` entries are a string (its label and value), a dict with `label`,
// `value`, `icon`, `shortcut`, `disabled` and `danger`, {"divider": True},
// or a dict with `label` and `items`: a submenu. Each item is keyed by its
// position ("0", or "3.1" in a submenu), which Carbon keeps as `data-value`,
// so values of any type survive.
import React from "react";
import { menu } from "../../srcjs/controllers/simple.js";
import { renderIcon } from "./icon.js";

const { createElement: h, useLayoutEffect, useMemo, useRef } = React;

const normalize = item => (item !== null && typeof item === "object" ? item : { label: String(item), value: item });

// The cds-menu-item elements for `items`, and each choosable item's value by
// its key
function menuItems(items, prefix, values) {
    return (items ?? []).map((entry, i) => {
        const item = normalize(entry);
        const key = prefix + i;

        if (item.divider) {
            return h("cds-menu-item-divider", { key });
        }

        const icon = renderIcon(item.icon, { slot: "render-icon", key: "icon" });

        if (Array.isArray(item.items)) {
            // cds-menu-item draws the submenu's cds-menu itself, around this
            // slot
            return h(
                "cds-menu-item",
                { key, label: item.label },
                icon,
                h("cds-menu-item-group", { key: "submenu", slot: "submenu", label: item.label }, menuItems(item.items, `${key}.`, values))
            );
        }

        values.set(key, item.value === undefined ? item.label : item.value);

        return h(
            "cds-menu-item",
            {
                key,
                label: item.label,
                "data-value": key,
                shortcut: item.shortcut,
                kind: item.danger ? "danger" : undefined,
                // React 18 sets custom elements' attributes as given: pass
                // boolean attributes only when true
                disabled: item.disabled ? "" : undefined
            },
            icon
        );
    });
}

// The menu (a cds-menu labelled `label`) for `items`. A choice is reported as
// the item's `value`, and `n_clicks` counts choices, so choosing the same
// item again still runs callbacks on `n_clicks`.
export function useMenu(ref, { items, label, n_clicks, setProps }) {
    const [children, values] = useMemo(() => {
        const map = new Map();
        return [menuItems(items, "", map), map];
    }, [items]);

    const latest = useRef(null);
    latest.current = { values, n_clicks, setProps };

    // Which clicks choose an item: the shared controller in
    // srcjs/controllers/simple.js
    useLayoutEffect(
        () =>
            menu.subscribe(ref.current, key => {
                const { values: map, n_clicks: count, setProps: report } = latest.current;
                if (map.has(key)) {
                    report?.({ value: map.get(key), n_clicks: (count ?? 0) + 1 });
                }
            }),
        [ref]
    );

    return h("cds-menu", { label }, children);
}
