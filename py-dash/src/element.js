// Hooks for wrapping a Carbon web component in a React component.
//
// React 18 (Dash's default) passes props to custom elements as string
// attributes and can't listen to their events, so the wrappers set
// properties and add listeners themselves, on a ref to the element. That
// also works unchanged with React 19, which Dash can be switched to.
import React from "react";
import { sameValue, setValues } from "../../srcjs/controllers/options.js";

const { useLayoutEffect, useRef } = React;

// Set properties on the element after every render. Undefined values are
// skipped, leaving Carbon's defaults; only changed values are assigned, so
// re-rendering with the value the element already has (e.g. the text a user
// just typed) doesn't touch it.
export function useProperties(ref, properties) {
    useLayoutEffect(() => {
        const el = ref.current;

        for (const [name, value] of Object.entries(properties)) {
            if (value !== undefined && el[name] !== value) {
                el[name] = value;
            }
        }
    });
}

// Keep an input in step with Dash through its controller (from
// srcjs/controllers/, shared with the Shiny bindings, which handle Carbon's
// events, quirks and value encoding):
//
// - after every render, write `value` if the element shows something else
//   (not if it already shows it: re-rendering with the value the user just
//   typed mustn't rewrite their text)
// - for choice inputs, first put the options' values (`values`) on the
//   element, and after new options, have Carbon re-read its items
// - report the user's changes with setProps, only when they differ from
//   `value` (a callback's own value isn't reported back)
//
// `empty` is what `value` means when it's None: [] for lists. `prop` is the
// Dash prop it reports as ("value"; e.g. an accordion item's "open"), or
// `toProps` turns the value into the props to report (a date range's
// [start, end] as start_date and end_date).
export function useController(ref, controller, { value, setProps, values, empty = null, prop = "value", toProps }) {
    const latest = useRef({ value, setProps, empty, prop, toProps });
    const lastValues = useRef(undefined);
    const mounted = useRef(false);

    useLayoutEffect(() => {
        latest.current = { value, setProps, empty, prop, toProps };
        const el = ref.current;
        const newValues = values !== undefined && values !== lastValues.current;

        if (newValues) {
            setValues(el, values);
            lastValues.current = values;
        }
        // Always on mount, so the element starts from Dash's value whatever
        // its own default
        if (!mounted.current || !sameValue(controller.read(el), value ?? empty)) {
            controller.write(el, value ?? empty);
            mounted.current = true;
        }
        if (newValues) {
            controller.refresh?.(el);
        }
    });

    useLayoutEffect(
        () =>
            controller.subscribe(ref.current, () => {
                const { value: current, setProps: report, empty: none, prop: name, toProps: props } = latest.current;
                const next = controller.read(ref.current);

                if (!sameValue(next, current ?? none)) {
                    report(props ? props(next) : { [name]: next });
                }
            }),
        [ref, controller]
    );
}

// Listen for an event on the element. The handler sees the latest props
// without re-adding the listener on every render. No `type`, no listener.
export function useEvent(ref, type, handler) {
    const latest = useRef(handler);

    useLayoutEffect(() => {
        latest.current = handler;
    });

    useLayoutEffect(() => {
        if (!type) {
            return undefined;
        }

        const el = ref.current;
        const listener = event => latest.current(event);

        el.addEventListener(type, listener);
        return () => el.removeEventListener(type, listener);
    }, [ref, type]);
}
