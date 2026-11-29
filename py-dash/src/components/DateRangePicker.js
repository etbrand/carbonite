import React from "react";
import PropTypes from "prop-types";
import { datePicker, isoDate } from "../../../srcjs/controllers/pickers.js";
import { dateInputs, useDatePickerProperties } from "../datepicker.js";
import { useController } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon date range picker: boxes for a start and an end date, with a
 * calendar. Like `dcc.DatePickerRange`, `start_date` and `end_date` are
 * "YYYY-MM-DD" strings, or None. A range is reported once both ends are
 * picked (or it's cleared).
 */
export default function DateRangePicker({
    id,
    start_date = null,
    end_date = null,
    label_start = "Start date",
    label_end = "End date",
    min_date_allowed,
    max_date_allowed,
    date_format = "m/d/Y",
    placeholder = "mm/dd/yyyy",
    size = "md",
    disabled = false,
    className,
    style,
    setProps
}) {
    const ref = useRef(null);

    // The limits first (useController writes the dates after), so dates
    // outside the old limits aren't rejected
    useDatePickerProperties(ref, { min_date_allowed: isoDate(min_date_allowed), max_date_allowed: isoDate(max_date_allowed), date_format, disabled });

    // Element handling (Carbon's "start/end" value, waiting for both ends):
    // the shared controller in srcjs/controllers/pickers.js
    useController(ref, datePicker, {
        value: [isoDate(start_date), isoDate(end_date)],
        setProps,
        toProps: ([start, end]) => ({ start_date: start, end_date: end })
    });

    return h(
        "cds-date-picker",
        { id, ref, class: className, style },
        dateInputs(
            [
                { kind: "from", label: label_start },
                { kind: "to", label: label_end }
            ],
            { placeholder, size }
        )
    );
}

DateRangePicker.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The range's start, as a "YYYY-MM-DD" string, or None.
     */
    start_date: PropTypes.string,

    /**
     * The range's end, as a "YYYY-MM-DD" string, or None.
     */
    end_date: PropTypes.string,

    /**
     * The start box's label.
     */
    label_start: PropTypes.string,

    /**
     * The end box's label.
     */
    label_end: PropTypes.string,

    /**
     * The earliest date that can be picked, as "YYYY-MM-DD".
     */
    min_date_allowed: PropTypes.string,

    /**
     * The latest date that can be picked, as "YYYY-MM-DD".
     */
    max_date_allowed: PropTypes.string,

    /**
     * How the boxes show dates, in Flatpickr's format: "m/d/Y" (the
     * default), "d/m/Y", "Y-m-d", ...
     */
    date_format: PropTypes.string,

    /**
     * Text shown in an empty box.
     */
    placeholder: PropTypes.string,

    /**
     * The boxes' height.
     */
    size: PropTypes.oneOf(["sm", "md", "lg"]),

    /**
     * Whether the picker can't be changed.
     */
    disabled: PropTypes.bool,

    /**
     * CSS classes for the date picker element.
     */
    className: PropTypes.string,

    /**
     * Inline CSS styles for the date picker element.
     */
    style: PropTypes.object,

    /**
     * Dash-assigned callback that reports prop changes to Dash.
     */
    setProps: PropTypes.func
};
