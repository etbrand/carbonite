// Controllers for the slider and the time picker. Same interface as
// simple.js (read, write, subscribe), shared by the Shiny bindings and the
// Dash wrappers.
//
// Both report changes that come in bursts (a dragged handle, typing) with
// onChange(true): "this one can wait". The Shiny bindings debounce those, as
// shiny::sliderInput() and textInput() do; other changes go at once.

function listen(el, type, handler) {
    el.addEventListener(type, handler);
    return () => el.removeEventListener(type, handler);
}

// ---------------------------------------------------------------- slider

const number = value => (value === null || value === undefined || value === "" ? null : Number(value));

// A two-handle slider has an upper value (`value-upper` in markup, Carbon's
// `unstable_valueUpper` property once upgraded)
export function isRange(el) {
    return el.unstable_valueUpper !== undefined ? el.unstable_valueUpper !== null : el.hasAttribute("value-upper");
}

// cds-slider: a number, or [start, end] for a range. Carbon fires
// cds-slider-changed for every step of a drag (and when the number box
// changes). Setting the value from code fires nothing.
export const slider = {
    read(el) {
        const value = number(el.value ?? el.getAttribute("value"));
        return isRange(el) ? [value, number(el.unstable_valueUpper ?? el.getAttribute("value-upper"))] : value;
    },
    write(el, value) {
        if (value == null) {
            return;
        }
        const [start, end] = [].concat(value).map(Number);
        if (!Number.isNaN(start)) {
            el.value = start;
        }
        if (isRange(el) && end !== undefined && !Number.isNaN(end)) {
            el.unstable_valueUpper = end;
        }
    },
    subscribe: (el, onChange) => listen(el, "cds-slider-changed", () => onChange(true))
};

// The same, reporting a drag only when the handle is let go (Carbon marks
// the events during a drag `intermediate: true`); keys and the number box
// still report at once
export const sliderOnRelease = {
    ...slider,
    subscribe: (el, onChange) =>
        listen(el, "cds-slider-changed", event => {
            if (event.detail?.intermediate !== true) {
                onChange(false);
            }
        })
};

// ----------------------------------------------------------- date picker

// cds-date-picker: Carbon keeps its value as an ISO date ("2026-01-31"), or
// "start/end" for a range (a picker with a `kind="to"` input). The value is
// one "YYYY-MM-DD" date or null, or [start, end] with null for a missing end.

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

export function isDateRange(el) {
    return el.querySelector('cds-date-picker-input[kind="to"]') !== null;
}

// A date as "YYYY-MM-DD", or null: Dash may send a datetime's ISO string
// ("2026-01-31T00:00:00"), which is cut to its date
export function isoDate(value) {
    const match = ISO_DATE.exec(typeof value === "string" ? value : "");
    return match ? match[0] : null;
}

export const datePicker = {
    read(el) {
        // Before Carbon upgrades the element, the value is only an attribute
        const [start = "", end = ""] = String(el.value ?? el.getAttribute("value") ?? "").split("/");
        return isDateRange(el) ? [start || null, end || null] : start || null;
    },
    // A date, [start, end], or Carbon's "start/end" (from R); null or "" to
    // clear. Dates that aren't ISO are dropped, and a range whose end is
    // before its start is ignored (Carbon would throw).
    write(el, value) {
        const parts = typeof value === "string" ? value.split("/") : [].concat(value ?? []);
        const [start, end] = parts.map(isoDate);
        const dates = isDateRange(el) ? (start ? [start, end].filter(Boolean) : []) : [start].filter(Boolean);

        if (dates.length === 2 && dates[0] > dates[1]) {
            return;
        }
        el.value = dates.join("/");
    },
    // Carbon fires cds-date-picker-changed whenever Flatpickr's selection
    // changes, including the first click of a range (its start only): a
    // range is reported once both ends are picked, or it's cleared. Setting
    // the value from code fires nothing.
    subscribe: (el, onChange) =>
        listen(el, "cds-date-picker-changed", event => {
            if (isDateRange(el) && event.detail?.selectedDates?.length === 1) {
                return;
            }
            onChange();
        })
};

// ----------------------------------------------------------- time picker

// cds-time-picker: its text, plus on a 12-hour clock (data-clock="12", the
// default) an AM/PM cds-time-picker-select. The value is a 24-hour "HH:MM"
// string, or null while the text isn't a time. Carbon doesn't validate or
// convert the text, so the controller does.

const TWELVE_HOUR = /^\s*(1[0-2]|0?[1-9]):([0-5][0-9])\s*$/;
const TWENTY_FOUR_HOUR = /^\s*([01]?[0-9]|2[0-3]):([0-5][0-9])\s*$/;
const pad = n => String(n).padStart(2, "0");

const isTwelveHour = el => el.dataset.clock !== "24";
const periodSelect = el => el.querySelector(":scope > cds-time-picker-select");
const timeText = el => String(el.value ?? el.getAttribute("value") ?? "");

export function parseTime(el) {
    const value = timeText(el);

    if (!isTwelveHour(el)) {
        const match = TWENTY_FOUR_HOUR.exec(value);
        return match ? `${pad(match[1])}:${match[2]}` : null;
    }

    const match = TWELVE_HOUR.exec(value);
    if (!match) return null;

    const select = periodSelect(el);
    const period = (select?.value || select?.getAttribute("value") || "AM").toUpperCase();
    const hour = (Number(match[1]) % 12) + (period === "PM" ? 12 : 0);
    return `${pad(hour)}:${match[2]}`;
}

// Show a 24-hour "HH:MM" time: as h:mm plus AM/PM on a 12-hour clock
export function showTime(el, time) {
    const select = periodSelect(el);
    const match = TWENTY_FOUR_HOUR.exec(time ?? "");

    if (!match) {
        el.value = "";
        return;
    }

    const hour = Number(match[1]);
    if (isTwelveHour(el)) {
        el.value = `${((hour + 11) % 12) + 1}:${match[2]}`;
        if (select) {
            select.value = hour >= 12 ? "PM" : "AM";
            select.setAttribute("value", select.value);
        }
    } else {
        el.value = `${pad(hour)}:${match[2]}`;
    }
}

// Invalid while there's text that isn't a time (checked when the user
// leaves the field, so it doesn't flag a time they're still typing)
export function markValidity(el) {
    el.invalid = timeText(el).trim() !== "" && parseTime(el) === null;
}

export const timePicker = {
    read: parseTime,
    write(el, value) {
        showTime(el, value);
        el.invalid = false;
    },
    subscribe(el, onChange) {
        // Carbon fires a plain `change` for each keystroke in the box (which
        // can wait), and cds-select-selected for AM/PM
        const changed = typing => {
            // Fix a time as soon as it's valid; flag it only on leaving
            if (el.invalid && parseTime(el) !== null) {
                el.invalid = false;
            }
            onChange(typing);
        };
        const stops = [
            listen(el, "change", () => changed(true)),
            listen(el, "cds-select-selected", () => changed(false)),
            listen(el, "focusout", () => markValidity(el))
        ];
        return () => stops.forEach(stop => stop());
    },
    // Disabling the picker disables its AM/PM select too
    setDisabled(el, disabled) {
        el.disabled = disabled;
        const select = periodSelect(el);
        if (select) {
            select.disabled = disabled;
        }
    }
};
