// Build the Carbon icon data that the Python packages' icon functions read
// (dash_carbonite.icon(), shiny_carbonite.carbon_icon()), as icons.json.gz at
// the path given:
//
//   node scripts/icons.mjs <output path>
//
// Part of `npm run build` here (for py-shiny) and in py-dash.
//
// The same data as the R package's (r-shiny/data-raw/icons.R): for each icon
// in @carbon/icons' metadata.json, its SVG artwork at 16, 20, 24 and 32px,
// each distinct artwork stored once with the sizes it's for (most icons use
// one artwork at every size), plus the names and aliases searched by
// icon_names() and used for suggestions.
//
// @carbon/icons is a dev dependency of srcjs/.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { resolve } from "node:path";

const ICONS = new URL("../node_modules/@carbon/icons/", import.meta.url);
if (!process.argv[2]) {
    throw new Error("Usage: node scripts/icons.mjs <output path>");
}
const OUT = resolve(process.argv[2]);
const SIZES = [16, 20, 24, 32];

const metadata = JSON.parse(readFileSync(new URL("metadata.json", ICONS), "utf8"));
const { version } = JSON.parse(readFileSync(new URL("package.json", ICONS), "utf8"));

const escapeAttr = value =>
    String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// One descriptor node ({elem, attrs, content}) as SVG markup
function nodeToSvg({ elem, attrs = {}, content = [] }) {
    const attrText = Object.entries(attrs)
        .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
        .join("");
    const inner = content.map(nodeToSvg).join("");

    return inner ? `<${elem}${attrText}>${inner}</${elem}>` : `<${elem}${attrText}/>`;
}

const icons = {};

for (const icon of metadata.icons) {
    const artworks = new Map();

    for (const size of SIZES) {
        // A few icons exist only as a "glyph" (e.g. small carets): use it at
        // every size
        const output =
            icon.output.find(o => String(o.descriptor.size) === String(size)) ??
            icon.output.find(o => o.descriptor.size === "glyph");

        if (!output) {
            throw new Error(`${icon.name} has no ${size}px artwork`);
        }

        const viewBox = output.descriptor.attrs.viewBox;
        const svg = output.descriptor.content.map(nodeToSvg).join("");
        const key = `${viewBox}\n${svg}`;

        if (!artworks.has(key)) {
            artworks.set(key, { sizes: [], view_box: viewBox, svg });
        }
        artworks.get(key).sizes.push(size);
    }

    if (icons[icon.name]) {
        throw new Error(`Duplicate icon name ${icon.name}`);
    }

    icons[icon.name] = {
        friendly_name: icon.friendlyName ?? icon.name,
        aliases: icon.aliases ?? [],
        artworks: [...artworks.values()]
    };
}

const json = JSON.stringify({ version, icons });
writeFileSync(OUT, gzipSync(json, { level: 9 }));

console.log(
    `Saved ${Object.keys(icons).length} icons from @carbon/icons ${version} to dash_carbonite/icons.json.gz ` +
        `(${Math.round(gzipSync(json, { level: 9 }).length / 1024)} KB).`
);
