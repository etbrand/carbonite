import React from "react";
import PropTypes from "prop-types";
import { datePicker, isoDate } from "../../../srcjs/controllers/pickers.js";
import { dateInputs, useDatePickerProperties } from "../datepicker.js";
import { useController } from "../element.js";

const { createElement: h, useRef } = React;

/**
 * A Carbon date picker: a box for a date, with a calendar. Like
 * `dcc.DatePickerSingle`, `date` is the date as a "YYYY-MM-DD" string, or
 * None. The user can pick a day or type a date in `date_format`.
 */
export default function DatePicker({
    id,
    date = null,
    label,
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

    // The limits first (useController writes the date after), so a date
    // outside the old limits isn't rejected
    useDatePickerProperties(ref, { min_date_allowed: isoDate(min_date_allowed), max_date_allowed: isoDate(max_date_allowed), date_format, disabled });

    // Element handling: the shared controller in srcjs/controllers/pickers.js
    useController(ref, datePicker, { value: isoDate(date), setProps, prop: "date" });

    return h("cds-date-picker", { id, ref, class: className, style }, dateInputs([{ kind: "single", label }], { placeholder, size }));
}

DatePicker.propTypes = {
    /**
     * The ID used to identify this component in Dash callbacks.
     */
    id: PropTypes.string,

    /**
     * The date, as a "YYYY-MM-DD" string (a datetime's ISO string is cut to
     * its date), or None.
     */
    date: PropTypes.string,

    /**
     * The picker's label.
     */
    label: PropTypes.string,

    /**
     * The earliest date that can be picked, as "YYYY-MM-DD".
     */
    min_date_allowed: PropTypes.string,

    /**
     * The latest date that can be picked, as "YYYY-MM-DD".
     */
    max_date_allowed: PropTypes.string,

    /**
     * How the box shows dates, in Flatpickr's format: "m/d/Y" (the default),
     * "d/m/Y", "Y-m-d", ...
     */
    date_format: PropTypes.string,

    /**
     * Text shown in the empty box.
     */
    placeholder: PropTypes.string,

    /**
     * The box's height.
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
