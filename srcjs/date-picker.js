// Carbon bug: `cds-date-picker` takes `min-date`/`max-date` as ISO dates
// ("2026-11-01"), but hands the strings to Flatpickr, which parses strings
// with the display format (`date-format`, "m/d/Y" by default). "2026-11-01"
// read as m/d/Y is a date in 2027, so every day is disabled and the initial
// value is rejected as before the minimum. Give Flatpickr Date objects
// instead.

// "YYYY-MM-DD" as a local date (what Flatpickr compares days against).
export function parseISODate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : undefined;
}

// Carbon bug: Carbon always puts the calendar below the input (its
// append-to plugin overrides Flatpickr's own placement), so a date picker
// near the bottom of the page opens a calendar that runs off it, its last
// rows out of reach. Like Flatpickr, open it above the input instead when it
// doesn't fit below and there's more room above.
export function placeCalendar(calendar, input, container, viewportHeight = window.innerHeight) {
    const height = calendar.offsetHeight;
    const { top, bottom } = input.getBoundingClientRect();
    const below = viewportHeight - bottom;

    if (height > below && top > below) {
        calendar.style.top = `${top - container.getBoundingClientRect().top - height}px`;
    }
}

// A Flatpickr plugin, after Carbon's: its positioning waits a microtask,
// so this waits two
const flipPlugin = () => fp => ({
    onPreCalendarPosition: async () => {
        await Promise.resolve();
        await Promise.resolve();
        const { calendarContainer, _positionElement: input, config } = fp;
        if (calendarContainer && input && config.appendTo) {
            placeCalendar(calendarContainer, input, config.appendTo);
        }
    }
});

export function patchDatePicker(DatePicker) {
    if (DatePicker.prototype._carbonitePatched) return;

    const { _setCalendar: setCalendar } = DatePicker.prototype;

    const plugins = Object.getOwnPropertyDescriptor(DatePicker.prototype, "_datePickerPlugins");
    if (plugins?.get) {
        Object.defineProperty(DatePicker.prototype, "_datePickerPlugins", {
            ...plugins,
            get() {
                return [...plugins.get.call(this), flipPlugin()];
            }
        });
    }

    DatePicker.prototype._setCalendar = function (property, calendar) {
        if (property !== "date") return setCalendar.call(this, property, calendar);

        calendar.set({
            minDate: parseISODate(this.minDate),
            maxDate: parseISODate(this.maxDate)
        });
        return calendar;
    };
    DatePicker.prototype._carbonitePatched = true;
}

// Patch before any date picker connects (see accordion.js for why
// synchronously).
const DatePicker = customElements.get("cds-date-picker");
if (DatePicker) {
    patchDatePicker(DatePicker);
} else {
    customElements.whenDefined("cds-date-picker")
        .then(() => patchDatePicker(customElements.get("cds-date-picker")));
}
