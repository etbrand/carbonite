// registerControllerBinding(): the Shiny binding every controller-backed
// input uses (bindings/controller-binding.js), tested once here against a
// stand-in controller; then each such binding's own settings. What each
// controller does with its element is in controllers.test.js.
import { describe, it, expect, vi } from "vitest";
import { registerControllerBinding } from "../bindings/controller-binding.js";
import "../bindings/carbon-checkbox-group.js";
import "../bindings/carbon-combo-box.js";
import "../bindings/carbon-date-picker.js";
import "../bindings/carbon-disclosure.js";
import "../bindings/carbon-dropdown.js";
import "../bindings/carbon-multi-select.js";
import "../bindings/carbon-number-input.js";
import "../bindings/carbon-popover.js";
import "../bindings/carbon-radio-group.js";
import "../bindings/carbon-select.js";
import "../bindings/carbon-slider.js";
import "../bindings/carbon-tabs.js";
import "../bindings/carbon-text-input.js";
import "../bindings/carbon-time-picker.js";
import "../bindings/carbon-toggle.js";
import "../bindings/carbon-structured-list.js";
import * as choices from "../controllers/choices.js";
import * as display from "../controllers/display.js";
import * as feedback from "../controllers/feedback.js";
import * as pickers from "../controllers/pickers.js";
import * as simple from "../controllers/simple.js";
import { mount } from "./helpers.js";

// A controller that records what the binding asks of it; its element's
// `current` is its value
function fakeController({ choices = false } = {}) {
    const calls = [];
    const listeners = new Set();
    const controller = {
        calls,
        read: el => el.current ?? null,
        write: (el, value) => {
            calls.push(["write", value]);
            el.current = value;
        },
        subscribe: (el, onChange) => {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
        change: canWait => listeners.forEach(onChange => onChange(canWait)),
        setDisabled: (el, disabled) => calls.push(["setDisabled", disabled])
    };
    if (choices) {
        controller.render = (el, options) => calls.push(["render", options]);
        controller.refresh = () => calls.push(["refresh"]);
    }
    return controller;
}

let count = 0;
const register = (controller, options) => registerControllerBinding(`test.fake${++count}`, "x-fake[id]", controller, options);

describe("registerControllerBinding", () => {
    it("finds the elements its selector matches", () => {
        const binding = register(fakeController());
        mount(`<div><x-fake id="a"></x-fake><x-fake></x-fake><x-other id="b"></x-other></div>`);

        expect(binding.find(document.body).toArray().map(el => el.id)).toEqual(["a"]);
    });

    it("reads the controller's value, with emptyValue for null", () => {
        const plain = register(fakeController());
        const empty = register(fakeController(), { emptyValue: "" });
        const el = mount(`<x-fake id="a"></x-fake>`);

        expect([plain.getValue(el), empty.getValue(el)]).toEqual([null, ""]);
        el.current = "b";
        expect([plain.getValue(el), empty.getValue(el)]).toEqual(["b", "b"]);
    });

    it("calls back on the controller's changes, rate-limited only with a ratePolicy and only those that can wait", () => {
        const plainController = fakeController();
        const limitedController = fakeController();
        const plain = register(plainController);
        const limited = register(limitedController, { ratePolicy: { policy: "debounce", delay: 250 } });
        const el = mount(`<x-fake id="a"></x-fake>`);
        const plainCallback = vi.fn();
        const limitedCallback = vi.fn();
        plain.subscribe(el, plainCallback);
        limited.subscribe(document.createElement("x-fake"), limitedCallback);

        plainController.change(true);
        limitedController.change(true);
        limitedController.change(undefined);

        expect(plainCallback.mock.calls).toEqual([[false]]);
        expect(limitedCallback.mock.calls).toEqual([[true], [false]]);
        expect(limited.getRatePolicy()).toEqual({ policy: "debounce", delay: 250 });
        expect(plain.getRatePolicy).toBeUndefined();
    });

    it("stops calling back when unsubscribed, and subscribes only once", () => {
        const controller = fakeController();
        const binding = register(controller);
        const el = mount(`<x-fake id="a"></x-fake>`);
        const first = vi.fn();
        const second = vi.fn();

        binding.subscribe(el, first);
        binding.subscribe(el, second);
        controller.change();
        expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 1]);

        binding.unsubscribe(el);
        controller.change();
        binding.receiveMessage(el, { value: "x" });
        expect(second).toHaveBeenCalledTimes(1);
    });

    it("applies a message's other keys as properties, disabled through the controller, then the value, then calls back", () => {
        const controller = fakeController();
        const binding = register(controller);
        const el = mount(`<x-fake id="a"></x-fake>`);
        const callback = vi.fn(() => controller.calls.push(["callback"]));
        binding.subscribe(el, callback);

        // The limits are set before the value, so it isn't clamped to old ones
        binding.receiveMessage(el, { max: 10, disabled: true, value: 8, id: "ignored" });

        expect([el.max, el.disabled, el.id]).toEqual([10, true, "a"]);
        expect(controller.calls).toEqual([["setDisabled", true], ["write", 8], ["callback"]]);
        expect(callback).toHaveBeenCalledWith(false);
    });

    it("renders new choices, keeping the current value unless the message sets one", () => {
        const controller = fakeController({ choices: true });
        const binding = register(controller);
        const el = mount(`<x-fake id="a"></x-fake>`);
        el.current = "b";
        const choices = [{ label: "B", value: "b" }];

        binding.receiveMessage(el, { choices });
        expect(controller.calls).toEqual([["render", choices], ["write", "b"], ["refresh"]]);

        controller.calls.length = 0;
        binding.receiveMessage(el, { choices, value: "c" });
        expect(controller.calls).toEqual([["render", choices], ["write", "c"], ["refresh"]]);

        // Without choices: no render
        controller.calls.length = 0;
        binding.receiveMessage(el, { value: "d" });
        expect(controller.calls).toEqual([["write", "d"]]);
    });

    it("takes the value from its valueKey, and declares a type when given one", () => {
        const controller = fakeController();
        const binding = register(controller, { valueKey: "toggled", type: "shiny.date" });
        const el = mount(`<x-fake id="a"></x-fake>`);

        binding.receiveMessage(el, { toggled: true, value: "a property" });
        expect([el.current, el.value]).toEqual([true, "a property"]);
        expect(binding.getType()).toBe("shiny.date");
        expect(register(fakeController()).getType).toBeUndefined();
    });
});

// Each binding's settings: its name and the elements it binds, its
// controller, what Shiny sees when nothing is chosen, the message key for
// the value, and its rate policy and type
const DEBOUNCE = { policy: "debounce", delay: 250 };
const BINDINGS = [
    // name, an element it binds, controller, value untouched, valueKey, ratePolicy, type
    ["carbon.textInput", `<cds-text-input id="x"></cds-text-input>`, simple.text, "", "value"],
    ["carbon.textInput", `<cds-password-input id="x"></cds-password-input>`, simple.text, "", "value"],
    ["carbon.textInput", `<cds-textarea id="x"></cds-textarea>`, simple.text, "", "value"],
    ["carbon.numberInput", `<cds-number-input id="x"></cds-number-input>`, simple.number, null, "value"],
    ["carbon.toggle", `<cds-toggle id="x"></cds-toggle>`, simple.toggle, false, "toggled"],
    ["carbon.select", `<cds-select id="x" data-values='["a"]'></cds-select>`, choices.select, "", "value"],
    ["carbon.dropdown", `<cds-dropdown id="x" data-values='["a"]'></cds-dropdown>`, choices.dropdown, "", "value"],
    ["carbon.comboBox", `<cds-combo-box id="x" data-values='["a"]'></cds-combo-box>`, choices.comboBox, "", "value"],
    ["carbon.multiSelect", `<cds-multi-select id="x" data-values='["a"]'></cds-multi-select>`, choices.multiSelect, [], "value"],
    ["carbon.checkboxGroup", `<cds-checkbox-group id="x" data-values='["a"]'></cds-checkbox-group>`, choices.checkboxGroup, [], "value"],
    ["carbon.radioGroup", `<cds-radio-button-group id="x" data-values='["a"]'></cds-radio-button-group>`, choices.radioGroup, null, "value"],
    ["carbon.structuredList", `<cds-structured-list class="carbonite-structured-list-input" id="x"></cds-structured-list>`, choices.structuredList, null, "selected"],
    ["carbon.tabs", `<cds-tabs id="x"></cds-tabs>`, display.tabs, null, "value"],
    ["carbon.expandableTile", `<cds-expandable-tile id="x"></cds-expandable-tile>`, display.expandableTile, false, "expanded"],
    ["carbon.accordionItem", `<cds-accordion-item id="x"></cds-accordion-item>`, display.accordionItem, false, "open"],
    ["carbon.popover", `<cds-popover class="carbonite-popover" id="x"></cds-popover>`, feedback.popover, false, "open"],
    ["carbon.slider", `<cds-slider id="x" value="5"></cds-slider>`, pickers.slider, 5, "value", DEBOUNCE],
    ["carbon.timePicker", `<cds-time-picker id="x" data-clock="24"></cds-time-picker>`, pickers.timePicker, null, "value", DEBOUNCE],
    ["carbon.datePicker", `<cds-date-picker id="x"></cds-date-picker>`, pickers.datePicker, null, "value", null, "shiny.date"]
];

describe.each(BINDINGS)("%s binding %s", (name, markup, controller, untouched, valueKey, ratePolicy = null, type = null) => {
    const binding = getBinding(name);

    it("binds the element when it has an id, and not without", () => {
        mount(`<div>${markup}${markup.replace(' id="x"', "")}</div>`);
        expect(binding.find(document.body).toArray().map(el => el.id)).toEqual(["x"]);
    });

    it(`reads ${JSON.stringify(untouched)} untouched, and writes "${valueKey}" through its controller`, () => {
        const el = mount(markup);
        expect(binding.getValue(el)).toEqual(untouched);

        const write = vi.spyOn(controller, "write").mockImplementation(() => {});
        binding.receiveMessage(el, { [valueKey]: "sent" });
        expect(write).toHaveBeenCalledWith(el, "sent");
        write.mockRestore();
    });

    it("has its rate policy and type", () => {
        expect(binding.getRatePolicy?.() ?? null).toEqual(ratePolicy);
        expect(binding.getType?.() ?? null).toBe(type);
    });
});
