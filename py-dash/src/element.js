// Hooks for wrapping a Carbon web component in a React component.
//
// React 18 (Dash's default) passes props to custom elements as string
// attributes and can't listen to their events, so the wrappers set
// properties and add listeners themselves, on a ref to the element. That
// also works unchanged with React 19, which Dash can be switched to.
import React from "react";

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
