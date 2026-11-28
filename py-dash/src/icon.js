// Render an icon from dash_carbonite.icon() ({view_box, svg, size}) as an
// inline SVG, with the attributes the R package's carbon_icon() uses.
//
// Components declare an `icon` prop with that shape inline in their
// propTypes (react-docgen can't follow an imported prop type).
import React from "react";

export function renderIcon(icon, attributes = {}) {
    if (icon == null) {
        return null;
    }

    return React.createElement("svg", {
        xmlns: "http://www.w3.org/2000/svg",
        viewBox: icon.view_box,
        width: icon.size ?? 16,
        height: icon.size ?? 16,
        fill: "currentColor",
        focusable: "false",
        preserveAspectRatio: "xMidYMid meet",
        className: "carbon-icon",
        "aria-hidden": "true",
        // Carbon's own artwork, from the package's icon data
        dangerouslySetInnerHTML: { __html: icon.svg },
        ...attributes
    });
}
