// Controllers for the feedback elements: the modal, notifications (inline and
// toast), the popover, and the progress indicator, plus setProgress() for
// the progress bar. Same interface as simple.js (read, write, subscribe),
// shared by the Shiny bindings and the Dash wrappers.
import { applyOptions, TOGGLED_EVENT } from "../popover.js";

// Events from this element only, not from one nested in it (a popover in a
// modal, a notification in a popover)
function listenOwn(el, types, handler) {
    const own = event => {
        if (event.target === el) handler(event);
    };
    types.forEach(type => el.addEventListener(type, own));
    return () => types.forEach(type => el.removeEventListener(type, own));
}

// A boolean property that may still be an attribute before Carbon upgrades
// the element
const isOn = (el, property) => (typeof el[property] === "boolean" ? el[property] : el.hasAttribute(property));

// Something the user can close: `open` says whether it's showing, and Carbon
// fires `event` after the user closes it
function closable(event) {
    return {
        read: el => isOn(el, "open"),
        write(el, open) {
            el.open = Boolean(open);
        },
        subscribe: (el, onChange) => listenOwn(el, [event], () => onChange())
    };
}

// cds-modal: whether it's open. Carbon closes it on its close button, Escape,
// a click outside (unless `prevent-close-on-click-outside`), and a click on
// an element with `data-modal-close`.
export const modal = closable("cds-modal-closed");

// cds-inline-notification and cds-toast-notification: whether it's showing.
// Carbon closes it on its close button, or a toast when its `timeout` runs
// out.
export const notification = closable("cds-notification-closed");

// cds-popover (with the class carbonite-popover): whether it's open.
// srcjs/popover.js opens and closes it on its trigger, firing TOGGLED_EVENT;
// Carbon closes it on an outside click, Escape, or tabbing away.
export const popover = {
    read: el => isOn(el, "open"),
    write(el, open) {
        applyOptions(el);
        el.open = Boolean(open);
        el.toggleAttribute("open", Boolean(open));
    },
    subscribe: (el, onChange) => listenOwn(el, [TOGGLED_EVENT, "cds-popover-closed"], () => onChange())
};

// cds-progress-indicator: the current step's index, from 0 (Carbon's
// `currentIndex`).
//
// Carbon only makes steps clickable when the indicator's `onChange` property
// is a function; with `data-clickable`, subscribe() sets it, and a click
// makes the clicked step current (Carbon only reports it).

function currentIndex(el) {
    const value = Number(el.currentIndex ?? el.getAttribute("current-index") ?? 0);
    return Number.isFinite(value) ? value : 0;
}

// Make step `index` current, within the steps. Returns whether it changed.
export function goToStep(el, index) {
    const last = Math.max(0, el.querySelectorAll(":scope > cds-progress-step").length - 1);
    const target = Math.min(Math.max(0, Math.round(Number(index) || 0)), last);
    if (target === currentIndex(el)) return false;

    el.currentIndex = target;
    el.setAttribute("current-index", target);
    return true;
}

export const progressIndicator = {
    read: currentIndex,
    write(el, index) {
        if (index != null) {
            goToStep(el, index);
        }
    },
    subscribe(el, onChange) {
        if (!el.hasAttribute("data-clickable")) {
            return () => {};
        }
        // Carbon calls this with its `change` event when a step is clicked
        el.onChange = event => {
            if (goToStep(el, event.detail.index)) onChange();
        };
        return () => {
            el.onChange = undefined;
        };
    }
};

// cds-progress-bar: set any of value, max, label, helperText and status. A
// null value makes it indeterminate: Carbon checks for no value at all.
const PROGRESS_PROPERTIES = ["value", "max", "label", "helperText", "status"];

export function setProgress(bar, properties) {
    PROGRESS_PROPERTIES.forEach(name => {
        if (name in properties && properties[name] !== undefined && bar[name] !== properties[name]) {
            bar[name] = properties[name];
        }
    });
    if ("value" in properties && properties.value == null) {
        bar.value = null;
        bar.removeAttribute("value");
    }
}
