// DataTable's column formats: the dicts `dash_table.Format` (and
// `dash_table.FormatTemplate`) serialise to, {"specifier", "prefix",
// "locale", "nully"}, applied with d3-format as `dash_table.DataTable` does,
// so the same formats work in both.
import { formatLocale } from "d3-format";

// dash_table's default locale
const DEFAULT_LOCALE = { symbol: ["$", ""], decimal: ".", group: ",", grouping: [3], percent: "%", separate_4digits: true };

/**
 * A column's formatter: a function from a cell's value to its text, or null
 * to show values as they are. Numbers are formatted by `specifier` (and SI
 * `prefix`); missing values (None, NaN) show `nully`.
 */
export function cellFormatter(format) {
    if (format == null || typeof format !== "object") return null;

    const nully = format.nully ?? "";
    const specifier = format.specifier ?? "";
    let number = null;
    if (specifier !== "") {
        const locale = { ...DEFAULT_LOCALE, ...(format.locale ?? {}) };
        const d3 = formatLocale({
            currency: locale.symbol,
            decimal: locale.decimal,
            thousands: locale.group,
            grouping: locale.grouping,
            percent: locale.percent,
            numerals: locale.numerals
        });
        const make = spec => (format.prefix == null ? d3.format(spec) : d3.formatPrefix(spec, format.prefix));
        const grouped = make(specifier);
        // Without separate_4digits, 4-digit numbers aren't grouped (1234, not 1,234)
        const plain = locale.separate_4digits === false ? make(specifier.replace(",", "")) : grouped;
        number = value => (Math.abs(value) < 10000 ? plain : grouped)(value);
    }

    return value => {
        if (value == null || (typeof value === "number" && Number.isNaN(value))) return nully;
        if (number && typeof value === "number") return number(value);
        return value;
    };
}
