// Shared by Tag, SelectableTag, DismissibleTag and OperationalTag: the
// attributes and icon every variant takes, as the R package's .tag_attribs().
import { renderIcon } from "./icon.js";

// Carbon's tag colours (the R package's .tag_types)
export const TAG_TYPES = [
    "gray",
    "cool-gray",
    "warm-gray",
    "red",
    "magenta",
    "purple",
    "blue",
    "cyan",
    "teal",
    "green",
    "high-contrast",
    "outline"
];

// The element's attributes: React 18 sets custom elements' attributes as
// given, so `disabled` is passed only when true
export function tagAttributes({ id, ref, type, size, disabled, className, style }) {
    return {
        id,
        ref,
        type,
        size,
        disabled: disabled ? "" : undefined,
        class: className,
        style
    };
}

// The icon, in Carbon's `icon` slot. (Carbon only shows it on md and lg
// tags.)
export const tagIcon = icon => renderIcon(icon, { slot: "icon" });
