// Runs before every test file (see `test.setupFiles` in vite.config.mjs).
// Carbon isn't loaded: `cds-*` elements are plain elements, so tests check
// the properties the wrappers set and dispatch the events Carbon would.
import React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";

// Tell React that act() is in use, so it applies updates synchronously
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Render a component into the document; returns its root and container.
globalThis.render = (component, props) => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    act(() => root.render(React.createElement(component, props)));

    return {
        container,
        rerender: newProps => act(() => root.render(React.createElement(component, newProps))),
        unmount: () => act(() => root.unmount())
    };
};

globalThis.act = act;
