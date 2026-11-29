// Shared by DatePicker and DateRangePicker: the date picker's inputs and
// properties.
import React from "react";
import { useProperties } from "./element.js";

const { createElement: h } = React;

// Carbon's limits and display format. An unset limit is "": no limit.
export function useDatePickerProperties(ref, { min_date_allowed, max_date_allowed, date_format, disabled }) {
    useProperties(ref, {
        minDate: min_date_allowed ?? "",
        maxDate: max_date_allowed ?? "",
        dateFormat: date_format,
        disabled
    });
}

// The picker's inputs, one per `inputs` entry ({kind, label}): Carbon is a
// range picker when one is kind "to". (Each component renders the
// cds-date-picker itself, so react-docgen finds it.)
export function dateInputs(inputs, { placeholder, size }) {
    return inputs.map(({ kind, label }) =>
        h("cds-date-picker-input", { key: kind, kind, "label-text": label, placeholder, size })
    );
}
