import { beforeEach, describe, it, expect, vi } from "vitest";
import { button, number, text, toggle } from "../controllers/simple.js";
import { checkboxGroup, comboBox, dropdown, multiSelect, radioGroup, select } from "../controllers/choices.js";
import { decode, encode, indexOfValue, normalizeOptions, setValues, valuesOf } from "../controllers/options.js";
import { mount, fire } from "./helpers.js";

// Carbon isn't loaded: `cds-*` elements are plain elements, so the tests
// set the properties Carbon would and fire its events.

describe("value encoding", () => {
    it("reads values from the data-values attribute (R markup)", () => {
        const el = mount(`<cds-dropdown id="d" data-values='["a", "b,c", 3]'></cds-dropdown>`);

        expect(valuesOf(el)).toEqual(["a", "b,c", 3]);
        expect(encode(el, "b,c")).toBe("1");
        expect(encode(el, "3")).toBe("2");
        expect(encode(el, "zzz")).toBe("");
        expect(decode(el, "2")).toBe(3);
        expect(decode(el, "")).toBeNull();
        expect(decode(el, "9")).toBeNull();
    });

    it("prefers values set as a property (Dash, and after render())", () => {
        const el = mount(`<cds-dropdown id="d" data-values='["old"]'></cds-dropdown>`);
        setValues(el, ["new"]);

        expect(decode(el, "0")).toBe("new");
    });

    it("falls back to the items' own values without either", () => {
        const el = mount(`<cds-dropdown id="d"></cds-dropdown>`);

        expect(encode(el, "a")).toBe("a");
        expect(decode(el, "a")).toBe("a");
        expect(decode(el, "")).toBeNull();
    });

    it("re-parses data-values when it changes", () => {
        const el = mount(`<cds-dropdown id="d" data-values='["a"]'></cds-dropdown>`);
        expect(decode(el, "0")).toBe("a");

        el.dataset.values = '["b"]';
        expect(decode(el, "0")).toBe("b");
    });

    it("matches values exactly first, then as strings", () => {
        expect(indexOfValue([1, "1"], "1")).toBe(1);
        expect(indexOfValue([1, 2], "2")).toBe(1);
        expect(indexOfValue(["a"], null)).toBe(-1);
    });

    it("normalises options the way dcc.Dropdown takes them", () => {
        expect(normalizeOptions({ a: "A" })).toEqual([{ label: "A", value: "a", disabled: false }]);
        expect(normalizeOptions([{ label: "G", options: [1] }])).toEqual([
            { label: "G", options: [{ label: "1", value: 1, disabled: false }] }
        ]);
    });
});

describe("simple controllers", () => {
    it("text: reads and writes value, empty as \"\"", () => {
        const el = mount(`<cds-text-input id="t"></cds-text-input>`);
        expect(text.read(el)).toBe("");

        text.write(el, "hi");
        expect(text.read(el)).toBe("hi");
        text.write(el, null);
        expect(el.value).toBe("");
    });

    it("toggle: reads and writes `toggled` as a boolean", () => {
        const el = mount(`<cds-toggle id="t"></cds-toggle>`);
        expect(toggle.read(el)).toBe(false);

        toggle.write(el, 1);
        expect(el.toggled).toBe(true);
    });

    it("number: null for empty or unreadable text", () => {
        const el = mount(`<cds-number-input id="n"></cds-number-input>`);
        expect(number.read(el)).toBeNull();

        number.write(el, 4.5);
        expect(el.value).toBe("4.5");
        expect(number.read(el)).toBe(4.5);

        el.value = "abc";
        expect(number.read(el)).toBeNull();
    });

    it("number: calls back after Carbon stores the typed value", async () => {
        const el = mount(`<cds-number-input id="n"></cds-number-input>`);
        const seen = [];
        number.subscribe(el, () => seen.push(number.read(el)));

        // Carbon fires the event, then stores the value
        el.value = "1";
        el.dispatchEvent(new CustomEvent("cds-number-input", { bubbles: true, composed: true }));
        el.value = "15";
        await Promise.resolve();

        expect(seen).toEqual([15]);
    });

    it("button: reports clicks unless disabled", () => {
        const el = mount(`<cds-button id="b"></cds-button>`);
        const onClick = vi.fn();
        const stop = button.subscribe(el, onClick);

        el.click();
        el.disabled = true;
        el.click();
        expect(onClick).toHaveBeenCalledTimes(1);

        stop();
        el.disabled = false;
        el.click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});

describe.each([
    ["select", select, "cds-select", "cds-select-selected"],
    ["dropdown", dropdown, "cds-dropdown", "cds-dropdown-selected"],
    ["comboBox", comboBox, "cds-combo-box", "cds-combo-box-selected"]
])("%s controller", (name, controller, tag, event) => {
    const make = () => mount(`<${tag} id="x" data-values='[10, "a,b"]'></${tag}>`);

    it("reads and writes the options' own values through indices", () => {
        const el = make();
        expect(controller.read(el)).toBeNull();

        controller.write(el, "a,b");
        expect(el.value).toBe("1");
        expect(controller.read(el)).toBe("a,b");

        controller.write(el, 10);
        expect(controller.read(el)).toBe(10);

        controller.write(el, "not an option");
        expect(el.value).toBe("");
    });

    it(`calls back on ${event} and stops when unsubscribed`, () => {
        const el = make();
        const onChange = vi.fn();
        const stop = controller.subscribe(el, onChange);

        fire(el, event);
        stop();
        fire(el, event);
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("renders new options valued by index, keeping their values on the element", () => {
        const el = make();

        controller.render(el, [{ label: "One", value: 1 }, { label: "Two", value: 2, disabled: true }]);

        const items = [...el.querySelectorAll(`${tag}-item`)];
        expect(items.map(i => [i.getAttribute("value"), i.textContent, i.hasAttribute("disabled")])).toEqual([
            ["0", "One", false],
            ["1", "Two", true]
        ]);
        expect(valuesOf(el)).toEqual([1, 2]);
    });

    it("asks Carbon to re-read the items on refresh", () => {
        const el = make();
        el.requestUpdate = vi.fn();

        controller.refresh(el);
        expect(el.requestUpdate).toHaveBeenCalledWith("value");
    });
});

describe("select controller", () => {
    it("renders groups", () => {
        const el = mount(`<cds-select id="s"></cds-select>`);

        select.render(el, ["All", { label: "Sizes", options: ["S", "M"] }]);

        const group = el.querySelector("cds-select-item-group");
        expect(group.getAttribute("label")).toBe("Sizes");
        expect([...group.children].map(i => i.getAttribute("value"))).toEqual(["1", "2"]);
        expect(valuesOf(el)).toEqual(["All", "S", "M"]);
    });

    it("replaces groups on a new render", () => {
        const el = mount(`<cds-select id="s"></cds-select>`);
        select.render(el, [{ label: "G", options: ["a"] }]);
        select.render(el, ["b"]);

        expect(el.querySelectorAll("cds-select-item-group").length).toBe(0);
        expect(el.querySelectorAll("cds-select-item").length).toBe(1);
    });
});

describe("comboBox controller", () => {
    it("re-reads after the list closes, once Carbon has updated", async () => {
        const el = mount(`<cds-combo-box id="c"></cds-combo-box>`);
        const onChange = vi.fn();
        comboBox.subscribe(el, onChange);

        el.open = true;
        fire(el, "cds-combo-box-toggled");
        await Promise.resolve();
        expect(onChange).not.toHaveBeenCalled();

        el.open = false;
        el.updateComplete = Promise.resolve();
        fire(el, "cds-combo-box-toggled");
        await el.updateComplete;
        await Promise.resolve();
        expect(onChange).toHaveBeenCalledTimes(1);
    });
});

describe("multiSelect controller", () => {
    it("reads and writes lists, commas in values included", () => {
        const el = mount(`<cds-multi-select id="m" data-values='["a", "b,c", 3]'></cds-multi-select>`);
        expect(multiSelect.read(el)).toEqual([]);

        multiSelect.write(el, ["b,c", 3, "zzz"]);
        expect(el.value).toBe("1,2");
        expect(multiSelect.read(el)).toEqual(["b,c", 3]);

        // A single value, not in a list
        multiSelect.write(el, "a");
        expect(multiSelect.read(el)).toEqual(["a"]);
    });

    it("initialises its value from items marked selected", () => {
        const el = mount(`<cds-multi-select id="m">
            <cds-multi-select-item value="0" selected></cds-multi-select-item>
            <cds-multi-select-item value="1"></cds-multi-select-item>
            <cds-multi-select-item value="2" selected></cds-multi-select-item>
        </cds-multi-select>`);

        multiSelect.initialize(el);
        expect(el.value).toBe("0,2");
    });
});

describe("checkboxGroup controller", () => {
    const make = () => {
        const el = mount(`<cds-checkbox-group id="g" data-values='["a", 2, "c"]'>
            <cds-checkbox value="0"></cds-checkbox>
            <cds-checkbox value="1"></cds-checkbox>
            <cds-checkbox value="2"></cds-checkbox>
        </cds-checkbox-group>`);
        return el;
    };
    const checked = el => [...el.querySelectorAll("cds-checkbox")].map(c => Boolean(c.checked));

    it("checks the boxes for the values, and reads them back in order", () => {
        const el = make();

        checkboxGroup.write(el, ["c", "2"]);
        expect(checked(el)).toEqual([false, true, true]);
        expect(checkboxGroup.read(el)).toEqual([2, "c"]);

        checkboxGroup.write(el, null);
        expect(checkboxGroup.read(el)).toEqual([]);
    });

    it("takes a single value as well as a list, matching it exactly", () => {
        const el = make();

        // Shiny sends a length-1 R vector as a scalar: "c" isn't "c" or 2 as part of a string
        checkboxGroup.write(el, "c");
        expect(checked(el)).toEqual([false, false, true]);
        checkboxGroup.write(el, 2);
        expect(checked(el)).toEqual([false, true, false]);
    });

    it("renders checkboxes with labels", () => {
        const el = make();
        checkboxGroup.render(el, ["x", "y"]);

        const boxes = [...el.querySelectorAll("cds-checkbox")];
        expect(boxes.map(b => [b.getAttribute("value"), b.getAttribute("label-text")])).toEqual([
            ["0", "x"],
            ["1", "y"]
        ]);
    });
});

describe("radioGroup controller", () => {
    const make = () =>
        mount(`<cds-radio-button-group id="r" name="r" data-values='["s", 2]'>
            <cds-radio-button value="0"></cds-radio-button>
            <cds-radio-button value="1"></cds-radio-button>
        </cds-radio-button-group>`);

    it("sets the group's value and checks the button", () => {
        const el = make();

        radioGroup.write(el, 2);
        expect(el.value).toBe("1");
        expect(radioGroup.read(el)).toBe(2);

        radioGroup.write(el, null);
        expect(radioGroup.read(el)).toBeNull();
    });

    it("calls back on a button's change event", () => {
        const el = make();
        const onChange = vi.fn();
        radioGroup.subscribe(el, onChange);

        fire(el.querySelector("cds-radio-button"), "cds-radio-button-changed");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("renders buttons sharing the group's name", () => {
        const el = make();
        radioGroup.render(el, ["x"]);

        const radio = el.querySelector("cds-radio-button");
        expect(radio.getAttribute("name")).toBe("r");
        expect(radio.getAttribute("label-text")).toBe("x");
    });
});

describe("nav controller", () => {
    let nav;

    beforeEach(async () => {
        nav = await import("../controllers/nav.js");
        window.scrollTo = vi.fn();
    });

    it("leaves modified clicks and links with a target to the browser", () => {
        const plain = { defaultPrevented: false, button: 0 };

        expect(nav.isBrowserClick(plain)).toBe(false);
        expect(nav.isBrowserClick(plain, "_self")).toBe(false);
        expect(nav.isBrowserClick(plain, "_blank")).toBe(true);
        expect(nav.isBrowserClick({ ...plain, ctrlKey: true })).toBe(true);
        expect(nav.isBrowserClick({ ...plain, metaKey: true })).toBe(true);
        expect(nav.isBrowserClick({ ...plain, button: 1 })).toBe(true);
        expect(nav.isBrowserClick({ ...plain, defaultPrevented: true })).toBe(true);
    });

    it("marks the current links, optionally only some", () => {
        const scope = mount(`<cds-side-nav><cds-side-nav-items>
            <cds-side-nav-link data-route="a" data-carbon-nav></cds-side-nav-link>
            <cds-side-nav-link data-route="b" data-carbon-nav></cds-side-nav-link>
            <cds-side-nav-link href="https://example.org"></cds-side-nav-link>
        </cds-side-nav-items></cds-side-nav>`);
        const [a, b, other] = scope.querySelectorAll("cds-side-nav-link");
        other.active = true;

        nav.markCurrent(scope, link => link.dataset.route === "b", "[data-carbon-nav]");
        expect([a.active, b.active, other.active]).toEqual([false, true, true]);

        nav.markCurrent(scope, () => false);
        expect(other.active).toBe(false);
    });

    it("scrolls to the top after navigating, and closes the nav on small screens only", () => {
        const scope = mount(`<cds-side-nav><cds-side-nav-link></cds-side-nav-link></cds-side-nav>`);
        const link = scope.querySelector("cds-side-nav-link");

        scope.expanded = true;
        window.matchMedia = vi.fn(() => ({ matches: false }));
        nav.afterNavigate(link);
        expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
        expect(scope.expanded).toBe(true);

        window.matchMedia = vi.fn(() => ({ matches: true }));
        nav.afterNavigate(link);
        expect(window.matchMedia).toHaveBeenCalledWith(nav.OVERLAY_QUERY);
        expect(scope.expanded).toBe(false);
    });
});

describe("display controllers", () => {
    let display;

    beforeEach(async () => {
        display = await import("../controllers/display.js");
    });

    it.each([
        ["expandableTile", "cds-expandable-tile", "expanded", "cds-expandable-tile-toggled"],
        ["accordionItem", "cds-accordion-item", "open", "cds-accordion-item-toggled"]
    ])("%s reads and writes whether it's open, and calls back when toggled", (name, tag, property, event) => {
        const controller = display[name];
        const el = mount(`<${tag} ${property}></${tag}>`);

        // Before Carbon upgrades it, from the attribute
        expect(controller.read(el)).toBe(true);
        controller.write(el, false);
        expect(el[property]).toBe(false);
        expect(controller.read(el)).toBe(false);

        const onChange = vi.fn();
        const stop = controller.subscribe(el, onChange);
        fire(el, event);
        stop();
        fire(el, event);
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("tabs reads and writes the selected tab's value", () => {
        const el = mount(`<cds-tabs id="t"></cds-tabs>`);
        expect(display.tabs.read(el)).toBeNull();

        display.tabs.write(el, "b");
        expect(el.value).toBe("b");
        expect(display.tabs.read(el)).toBe("b");

        const onChange = vi.fn();
        display.tabs.subscribe(el, onChange);
        fire(el, "cds-tabs-selected");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("selectableTag reads and writes `selected`, keeping the attribute in step", () => {
        const el = mount(`<cds-selectable-tag></cds-selectable-tag>`);
        expect(display.selectableTag.read(el)).toBe(false);

        display.selectableTag.write(el, true);
        expect(el.selected).toBe(true);
        expect(el.hasAttribute("selected")).toBe(true);
    });

    it("dismissibleTag reads whether it's been dismissed, and can show it again", () => {
        const el = mount(`<cds-dismissible-tag></cds-dismissible-tag>`);
        expect(display.dismissibleTag.read(el)).toBe(false);

        el.open = false;
        expect(display.dismissibleTag.read(el)).toBe(true);

        display.dismissibleTag.write(el, false);
        expect(el.open).toBe(true);
    });

    it("operationalTag reports clicks, and stops Carbon selecting it", () => {
        const el = mount(`<cds-operational-tag></cds-operational-tag>`);
        const onClick = vi.fn();
        display.operationalTag.subscribe(el, onClick);

        const event = new CustomEvent("cds-operational-tag-beingselected", { bubbles: true, cancelable: true });
        el.dispatchEvent(event);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(event.defaultPrevented).toBe(true);
    });
});

describe("picker controllers", () => {
    it("slider reads a number, or [start, end] for a range, and writes both ends", async () => {
        const { slider } = await import("../controllers/pickers.js");
        const single = mount(`<cds-slider id="s" value="30"></cds-slider>`);
        expect(slider.read(single)).toBe(30);
        slider.write(single, 12);
        expect(single.value).toBe(12);
        // No value: leave it as it is
        slider.write(single, null);
        expect(slider.read(single)).toBe(12);

        const range = mount(`<cds-slider id="r" value="200" value-upper="800"></cds-slider>`);
        expect(slider.read(range)).toEqual([200, 800]);
        slider.write(range, [10, 20]);
        expect(slider.read(range)).toEqual([10, 20]);
    });

    it("slider reports cds-slider-changed as a change that can wait", async () => {
        const { slider } = await import("../controllers/pickers.js");
        const el = mount(`<cds-slider id="s" value="1"></cds-slider>`);
        const onChange = vi.fn();
        const stop = slider.subscribe(el, onChange);

        fire(el, "input");
        expect(onChange).not.toHaveBeenCalled();
        fire(el, "cds-slider-changed");
        expect(onChange).toHaveBeenCalledWith(true);

        stop();
        fire(el, "cds-slider-changed");
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    // A 12-hour picker: its text and AM/PM, read as a 24-hour time
    const twelveHour = (text, period = "AM") =>
        mount(`<cds-time-picker id="t" data-clock="12" value="${text}"><cds-time-picker-select value="${period}"></cds-time-picker-select></cds-time-picker>`);

    it.each([
        ["9:30", "AM", "09:30"],
        ["09:30", "AM", "09:30"],
        ["12:15", "AM", "00:15"],
        ["12:15", "PM", "12:15"],
        ["2:05", "PM", "14:05"],
        [" 11:59 ", "PM", "23:59"]
    ])("timePicker reads 12-hour %j %s as %j", async (text, period, expected) => {
        const { timePicker } = await import("../controllers/pickers.js");
        expect(timePicker.read(twelveHour(text, period))).toBe(expected);
    });

    it.each(["", "13:00", "0:30", "9:60", "930", "9:3", "abc"])("timePicker reads 12-hour %j as null", async text => {
        const { timePicker } = await import("../controllers/pickers.js");
        expect(timePicker.read(twelveHour(text))).toBeNull();
    });

    it("timePicker reads and writes 24-hour times, on either clock", async () => {
        const { timePicker } = await import("../controllers/pickers.js");
        const twelve = mount(
            `<cds-time-picker id="t" data-clock="12" value="2:05"><cds-time-picker-select value="PM"></cds-time-picker-select></cds-time-picker>`
        );
        expect(timePicker.read(twelve)).toBe("14:05");
        twelve.invalid = true;
        timePicker.write(twelve, "00:10");
        expect([twelve.value, twelve.querySelector("cds-time-picker-select").value]).toEqual(["12:10", "AM"]);
        expect(twelve.invalid).toBe(false);

        const twentyFour = mount(`<cds-time-picker id="u" data-clock="24" value="7:5"></cds-time-picker>`);
        expect(timePicker.read(twentyFour)).toBeNull();
        timePicker.write(twentyFour, "18:45");
        expect(timePicker.read(twentyFour)).toBe("18:45");
        timePicker.write(twentyFour, null);
        expect(twentyFour.value).toBe("");
    });

    it("timePicker reports typing as able to wait and AM/PM at once, and flags bad times on leaving", async () => {
        const { timePicker } = await import("../controllers/pickers.js");
        const el = mount(
            `<cds-time-picker id="t" data-clock="12" value="9:30"><cds-time-picker-select value="AM"></cds-time-picker-select></cds-time-picker>`
        );
        const onChange = vi.fn();
        const stop = timePicker.subscribe(el, onChange);

        fire(el, "change");
        expect(onChange).toHaveBeenLastCalledWith(true);
        fire(el.querySelector("cds-time-picker-select"), "cds-select-selected");
        expect(onChange).toHaveBeenLastCalledWith(false);

        el.value = "25:00";
        fire(el, "focusout");
        expect(el.invalid).toBe(true);
        el.value = "11:00";
        fire(el, "change");
        expect(el.invalid).toBe(false);

        stop();
        fire(el, "change");
        expect(onChange).toHaveBeenCalledTimes(3);
    });

    it("timePicker disables its AM/PM select with it", async () => {
        const { timePicker } = await import("../controllers/pickers.js");
        const el = mount(`<cds-time-picker id="t"><cds-time-picker-select></cds-time-picker-select></cds-time-picker>`);

        timePicker.setDisabled(el, true);
        expect([el.disabled, el.querySelector("cds-time-picker-select").disabled]).toEqual([true, true]);
    });
});

describe("contentSwitcher controller", () => {
    const make = () => {
        document.body.innerHTML =
            `<cds-content-switcher id="v" value="a">` +
            `<cds-content-switcher-item value="a" target="p0" selected>A</cds-content-switcher-item>` +
            `<cds-content-switcher-item value="b" target="p1">B</cds-content-switcher-item>` +
            `<cds-content-switcher-item value="c" disabled>C</cds-content-switcher-item>` +
            `</cds-content-switcher><div id="p0"></div><div id="p1" hidden></div>`;
        return document.getElementById("v");
    };

    it("reads the selected option, and selects one by value, showing its panel", async () => {
        const { contentSwitcher } = await import("../controllers/display.js");
        const el = make();
        expect(contentSwitcher.read(el)).toBe("a");

        contentSwitcher.write(el, ["b"]);
        expect(contentSwitcher.read(el)).toBe("b");
        expect(el.value).toBe("b");
        expect(el.querySelector('[value="c"]').hideDivider).toBe(true);
        expect([document.getElementById("p0").hidden, document.getElementById("p1").hidden]).toEqual([true, false]);

        // Not a disabled or unknown option, nor null
        contentSwitcher.write(el, "c");
        contentSwitcher.write(el, "zzz");
        contentSwitcher.write(el, null);
        expect(contentSwitcher.read(el)).toBe("b");
    });

    it("reports cds-content-switcher-selected", async () => {
        const { contentSwitcher } = await import("../controllers/display.js");
        const el = make();
        const onChange = vi.fn();
        const stop = contentSwitcher.subscribe(el, onChange);

        fire(el, "cds-content-switcher-beingselected");
        fire(el, "cds-content-switcher-selected");
        stop();
        fire(el, "cds-content-switcher-selected");
        expect(onChange).toHaveBeenCalledTimes(1);
    });
});

describe("sliderOnRelease controller", () => {
    it("skips the events during a drag, reporting the rest", async () => {
        const { sliderOnRelease } = await import("../controllers/pickers.js");
        const el = mount(`<cds-slider id="s" value="1"></cds-slider>`);
        const onChange = vi.fn();
        sliderOnRelease.subscribe(el, onChange);

        fire(el, "cds-slider-changed", { value: 2, intermediate: true });
        expect(onChange).not.toHaveBeenCalled();
        // The end of a drag, a key press, and the number box (whose
        // `intermediate` is the text typed)
        fire(el, "cds-slider-changed", { value: 3 });
        fire(el, "cds-slider-changed", { value: 4, intermediate: false });
        fire(el, "cds-slider-changed", { value: 5, intermediate: "5" });
        expect(onChange).toHaveBeenCalledTimes(3);
    });
});

describe("datePicker controller", () => {
    const single = (value = "") =>
        mount(`<cds-date-picker id="d"${value ? ` value="${value}"` : ""}><cds-date-picker-input kind="single"></cds-date-picker-input></cds-date-picker>`);
    const range = (value = "") =>
        mount(
            `<cds-date-picker id="r"${value ? ` value="${value}"` : ""}>` +
                `<cds-date-picker-input kind="from"></cds-date-picker-input><cds-date-picker-input kind="to"></cds-date-picker-input></cds-date-picker>`
        );

    it("reads one date or null, and [start, end] for a range", async () => {
        const { datePicker } = await import("../controllers/pickers.js");

        expect(datePicker.read(single("2026-12-01"))).toBe("2026-12-01");
        expect(datePicker.read(single())).toBeNull();
        expect(datePicker.read(range("2026-01-01/2026-03-31"))).toEqual(["2026-01-01", "2026-03-31"]);
        expect(datePicker.read(range("2026-01-01"))).toEqual(["2026-01-01", null]);
        expect(datePicker.read(range())).toEqual([null, null]);
    });

    it("writes dates, [start, end], or Carbon's start/end, and clears with null or ''", async () => {
        const { datePicker } = await import("../controllers/pickers.js");
        const one = single("2026-01-01");

        datePicker.write(one, "2026-02-03T00:00:00");
        expect(one.value).toBe("2026-02-03");
        datePicker.write(one, null);
        expect(one.value).toBe("");

        const both = range();
        datePicker.write(both, ["2026-01-01", "2026-01-31"]);
        expect(both.value).toBe("2026-01-01/2026-01-31");
        datePicker.write(both, "2026-02-01/2026-02-28");
        expect(both.value).toBe("2026-02-01/2026-02-28");
        datePicker.write(both, ["2026-03-01", null]);
        expect(both.value).toBe("2026-03-01");
        // No start: nothing Carbon can show
        datePicker.write(both, [null, "2026-03-05"]);
        expect(both.value).toBe("");
        datePicker.write(both, "");
        expect(both.value).toBe("");
    });

    it("ignores a range that ends before it starts, and dates that aren't ISO", async () => {
        const { datePicker } = await import("../controllers/pickers.js");
        const both = range("2026-01-01/2026-01-31");

        datePicker.write(both, ["2026-05-01", "2026-04-01"]);
        expect(both.value ?? both.getAttribute("value")).toBe("2026-01-01/2026-01-31");

        const one = single();
        datePicker.write(one, "01/02/2026");
        expect(one.value).toBe("");
    });

    it("reports changes, waiting for both ends of a range", async () => {
        const { datePicker } = await import("../controllers/pickers.js");
        const el = range();
        const onChange = vi.fn();
        const stop = datePicker.subscribe(el, onChange);

        fire(el, "change");
        fire(el, "cds-date-picker-changed", { selectedDates: [new Date()] });
        expect(onChange).not.toHaveBeenCalled();
        fire(el, "cds-date-picker-changed", { selectedDates: [new Date(), new Date()] });
        fire(el, "cds-date-picker-changed", { selectedDates: [] });
        expect(onChange).toHaveBeenCalledTimes(2);

        stop();
        fire(el, "cds-date-picker-changed", { selectedDates: [] });
        expect(onChange).toHaveBeenCalledTimes(2);
    });
});

describe("menu controller", () => {
    it("reports the chosen item's data-value, each time, but not disabled items or submenu openers", async () => {
        const { menu } = await import("../controllers/simple.js");
        const el = mount(`<cds-menu-button id="m"><cds-menu>
            <cds-menu-item label="Edit" data-value="0"><svg slot="render-icon"></svg></cds-menu-item>
            <cds-menu-item label="Locked" data-value="1" disabled></cds-menu-item>
            <cds-menu-item label="Export"><cds-menu-item-group slot="submenu">
                <cds-menu-item label="CSV" data-value="2.0"></cds-menu-item>
            </cds-menu-item-group></cds-menu-item>
        </cds-menu></cds-menu-button>`);
        const onChoose = vi.fn();
        const stop = menu.subscribe(el, onChoose);
        const click = node => node.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));

        click(el.querySelector("svg"));
        click(el.querySelector('[data-value="0"]'));
        click(el.querySelector('[data-value="1"]'));
        click(el.querySelector('[label="Export"]'));
        click(el.querySelector('[data-value="2.0"]'));
        expect(onChoose.mock.calls).toEqual([["0"], ["0"], ["2.0"]]);

        stop();
        click(el.querySelector('[data-value="0"]'));
        expect(onChoose).toHaveBeenCalledTimes(3);
    });
});

describe("fileUploader controller", () => {
    const file = name => new File(["x"], name);
    const choose = (el, type, files) => fire(el, type, { addedFiles: files });

    it("reports the chosen or dropped files, the first only unless the chooser takes several", async () => {
        const { fileUploader } = await import("../controllers/files.js");
        const el = mount(`<cds-file-uploader><cds-file-uploader-drop-container></cds-file-uploader-drop-container></cds-file-uploader>`);
        const chooser = el.querySelector("cds-file-uploader-drop-container");
        const onFiles = vi.fn();
        const stop = fileUploader.subscribe(el, onFiles);

        choose(chooser, "cds-file-uploader-drop-container-changed", [file("a.csv"), file("b.csv")]);
        expect(onFiles.mock.calls[0][0].map(f => f.name)).toEqual(["a.csv"]);

        chooser.setAttribute("multiple", "");
        choose(chooser, "cds-file-uploader-drop-container-changed", [file("a.csv"), file("b.csv")]);
        expect(onFiles.mock.calls[1][0].map(f => f.name)).toEqual(["a.csv", "b.csv"]);

        // Nothing left after Carbon's accept filter: nothing to report
        choose(chooser, "cds-file-uploader-drop-container-changed", []);
        expect(onFiles).toHaveBeenCalledTimes(2);

        stop();
        choose(chooser, "cds-file-uploader-drop-container-changed", [file("a.csv")]);
        expect(onFiles).toHaveBeenCalledTimes(2);
    });

    it("reports closed files in the list", async () => {
        const { fileUploader } = await import("../controllers/files.js");
        const el = mount(`<cds-file-uploader><cds-file-uploader-item>a.csv</cds-file-uploader-item></cds-file-uploader>`);
        const onRemove = vi.fn();
        fileUploader.onRemove(el, onRemove);

        fire(el.querySelector("cds-file-uploader-item"), "cds-file-uploader-item-deleted");
        expect(onRemove).toHaveBeenCalledWith(el.querySelector("cds-file-uploader-item"));
    });
});

describe("file uploader accept patch", () => {
    it.each([
        ["image/*", { name: "photo.png", type: "image/png" }, true],
        ["image/*", { name: "notes.txt", type: "text/plain" }, false],
        [".jpg", { name: "photo.JPG", type: "image/jpeg" }, true],
        [".csv,.tsv", { name: "data.TSV", type: "" }, true],
        ["text/csv", { name: "data.txt", type: "TEXT/CSV" }, true],
        [".csv", { name: "data.csv.zip", type: "application/zip" }, false],
        ["", { name: "anything", type: "" }, true]
    ])("accept %j: %j is %s", async (accept, file, expected) => {
        const { accepts } = await import("../file-uploader-accept.js");
        expect(accepts(accept, file)).toBe(expected);
    });

    it("filters Carbon's chosen files itself, leaving `accept` as it was", async () => {
        const { patchAccept } = await import("../file-uploader-accept.js");
        class FakeChooser {}
        // Like Carbon's: filters by exact match unless `accept` is empty
        FakeChooser.prototype._getFiles = function (event) {
            return event.files.filter(f => !this.accept || this.accept.split(",").includes(f.type));
        };
        patchAccept(FakeChooser);
        patchAccept(FakeChooser); // idempotent

        const chooser = Object.assign(new FakeChooser(), { accept: "image/*" });
        const files = [{ name: "a.png", type: "image/png" }, { name: "b.txt", type: "text/plain" }];

        expect(chooser._getFiles({ type: "change", files }).map(f => f.name)).toEqual(["a.png"]);
        expect(chooser.accept).toBe("image/*");
        // Other events: Carbon's own handling
        expect(chooser._getFiles({ type: "other", files })).toEqual([]);
    });
});

describe("feedback controllers", () => {
    it.each([
        ["modal", "cds-modal", "cds-modal-closed"],
        ["notification", "cds-inline-notification", "cds-notification-closed"]
    ])("%s reads and writes `open`, and reports the user closing it", async (name, tag, event) => {
        const controllers = await import("../controllers/feedback.js");
        const controller = controllers[name];
        const el = mount(`<${tag} open><span>Nested <${tag}></${tag}></span></${tag}>`);
        expect(controller.read(el)).toBe(true);

        controller.write(el, false);
        expect(el.open).toBe(false);

        const onChange = vi.fn();
        const stop = controller.subscribe(el, onChange);
        fire(el.querySelector(`span > ${tag}`), event);
        expect(onChange).not.toHaveBeenCalled();
        fire(el, event);
        expect(onChange).toHaveBeenCalledTimes(1);

        stop();
        fire(el, event);
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("popover writes `open` (and its options) without an event, and reports toggles and Carbon closing it", async () => {
        const { popover } = await import("../controllers/feedback.js");
        const { TOGGLED_EVENT } = await import("../popover.js");
        const el = mount(`<cds-popover class="carbonite-popover" data-caret="false"><button>?</button></cds-popover>`);
        const onChange = vi.fn();
        popover.subscribe(el, onChange);

        expect(popover.read(el)).toBe(false);
        popover.write(el, true);
        expect([el.open, el.hasAttribute("open"), el.caret]).toEqual([true, true, false]);
        expect(onChange).not.toHaveBeenCalled();

        fire(el, TOGGLED_EVENT);
        fire(el, "cds-popover-closed");
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("progressIndicator reads and writes the step index within the steps, and makes steps clickable", async () => {
        const { progressIndicator } = await import("../controllers/feedback.js");
        const steps = `<cds-progress-step></cds-progress-step>`.repeat(3);
        const el = mount(`<cds-progress-indicator current-index="1" data-clickable>${steps}</cds-progress-indicator>`);
        expect(progressIndicator.read(el)).toBe(1);

        progressIndicator.write(el, 9);
        expect(progressIndicator.read(el)).toBe(2);

        const onChange = vi.fn();
        const stop = progressIndicator.subscribe(el, onChange);
        el.onChange({ detail: { index: 0 } });
        expect(progressIndicator.read(el)).toBe(0);
        expect(onChange).toHaveBeenCalledTimes(1);

        stop();
        expect(el.onChange).toBeUndefined();

        // Not clickable: Carbon's onChange is left unset
        const plain = mount(`<cds-progress-indicator>${steps}</cds-progress-indicator>`);
        progressIndicator.subscribe(plain, onChange);
        expect(plain.onChange).toBeUndefined();
    });

    it("setProgress sets the given properties, and a null value makes the bar indeterminate", async () => {
        const { setProgress } = await import("../controllers/feedback.js");
        const bar = mount(`<cds-progress-bar value="10"></cds-progress-bar>`);

        setProgress(bar, { value: 40, label: "Loading", helperText: "40%" });
        expect([bar.value, bar.label, bar.helperText]).toEqual([40, "Loading", "40%"]);

        setProgress(bar, { value: null });
        expect([bar.value, bar.hasAttribute("value")]).toEqual([null, false]);
    });
});

describe("structuredList controller", () => {
    const list = (attributes, values) =>
        mount(
            `<cds-structured-list id="l" ${attributes}><cds-structured-list-body>` +
                values.map(v => `<cds-structured-list-row selection-value="${v}"></cds-structured-list-row>`).join("") +
                `</cds-structured-list-body></cds-structured-list>`
        );

    it("reads the selected row's key (R markup), as a number for row numbers", async () => {
        const { structuredList } = await import("../controllers/choices.js");
        const keyed = list("", ["ann", "bob"]);
        expect(structuredList.read(keyed)).toBeNull();

        structuredList.write(keyed, "bob");
        expect(structuredList.read(keyed)).toBe("bob");
        const [ann, bob] = keyed.querySelectorAll("cds-structured-list-row");
        expect([ann.selected, bob.selected, bob.hasAttribute("selected"), ann.tabIndex, bob.tabIndex]).toEqual([false, true, true, -1, 0]);

        structuredList.write(keyed, null);
        expect(structuredList.read(keyed)).toBeNull();

        const numbered = list('data-row-key-type="index"', [1, 2]);
        structuredList.write(numbered, 2);
        expect(structuredList.read(numbered)).toBe(2);
    });

    it("maps rows to the element's values (Dash), so keys of any type survive", async () => {
        const { structuredList } = await import("../controllers/choices.js");
        const { setValues } = await import("../controllers/options.js");
        const el = list("", [0, 1, 2]);
        setValues(el, [10, "b,c", 30]);

        structuredList.write(el, ["b,c"]);
        expect(el.querySelectorAll("cds-structured-list-row")[1].selected).toBe(true);
        expect(structuredList.read(el)).toBe("b,c");

        structuredList.write(el, 99);
        expect(structuredList.read(el)).toBeNull();
    });

    it("reports clicks and keys after Carbon's row has handled them", async () => {
        const { structuredList } = await import("../controllers/choices.js");
        const el = list("", ["a"]);
        const onChange = vi.fn();
        const stop = structuredList.subscribe(el, onChange);

        fire(el.querySelector("cds-structured-list-row"), "click");
        expect(onChange).not.toHaveBeenCalled();
        await Promise.resolve();
        expect(onChange).toHaveBeenCalledTimes(1);

        stop();
        fire(el, "keydown");
        await Promise.resolve();
        expect(onChange).toHaveBeenCalledTimes(1);
    });
});

describe("table controller", () => {
    it("sortRows orders numbers by value and text by collation, missing last, ties in data order", async () => {
        const { sortRows } = await import("../controllers/table.js");
        const names = rows => rows.map(r => r.name);
        const ages = [
            { index: 1, key: 34, name: "Ann" },
            { index: 2, key: 9, name: "Bob" },
            { index: 3, key: null, name: "Cy" },
            { index: 4, key: 110, name: "Dee" },
            { index: 5, key: 9, name: "Eve" }
        ];

        expect(names(sortRows(ages, "ascending", { numeric: true }))).toEqual(["Bob", "Eve", "Ann", "Dee", "Cy"]);
        expect(names(sortRows(ages, "descending", { numeric: true }))).toEqual(["Dee", "Ann", "Bob", "Eve", "Cy"]);
        expect(names(sortRows(ages, "none", { numeric: true }))).toEqual(["Ann", "Bob", "Cy", "Dee", "Eve"]);

        const text = [
            { index: 1, key: "beta" },
            { index: 2, key: "" },
            { index: 3, key: "Alpha" }
        ];
        expect(sortRows(text, "ascending").map(r => r.key)).toEqual(["Alpha", "beta", ""]);
        // The input isn't changed
        expect(text.map(r => r.index)).toEqual([1, 2, 3]);
    });

    it("rowMatches is Carbon's search: the row's text, else its details', ignoring case", async () => {
        const { rowMatches } = await import("../controllers/table.js");

        expect(rowMatches("Ann 34 Red", "red")).toBe(true);
        expect(rowMatches("Ann 34 Red", "blue")).toBe(false);
        expect(rowMatches("Ann 34 Red", "NOTES", "Ann's notes")).toBe(true);
        expect(rowMatches("anything", "")).toBe(true);
    });

    it("pageWindow clamps the page and gives its rows' range", async () => {
        const { pageWindow } = await import("../controllers/table.js");

        expect(pageWindow(12, 1, 5)).toEqual({ page: 1, pages: 3, start: 0, end: 5 });
        expect(pageWindow(12, 3, 5)).toEqual({ page: 3, pages: 3, start: 10, end: 12 });
        expect(pageWindow(12, 9, 5)).toEqual({ page: 3, pages: 3, start: 10, end: 12 });
        expect(pageWindow(0, 2, 5)).toEqual({ page: 1, pages: 1, start: 0, end: 0 });
        expect(pageWindow(30, 0, 0)).toEqual({ page: 1, pages: 3, start: 0, end: 10 });
    });

    it("syncCarbonSelection takes the selected count from outside, for a table showing one page", async () => {
        const { syncCarbonSelection } = await import("../controllers/table.js");
        const table = mount(`<cds-table><cds-table-toolbar><cds-table-batch-actions></cds-table-batch-actions>
            <cds-table-toolbar-content></cds-table-toolbar-content></cds-table-toolbar>
            <cds-table-body><cds-table-row selected></cds-table-row><cds-table-row></cds-table-row></cds-table-body></cds-table>`);
        const batch = table.querySelector("cds-table-batch-actions");

        syncCarbonSelection(table);
        expect([batch.selectedRowsCount, batch.active]).toEqual([1, true]);

        syncCarbonSelection(table, { selectedCount: 7 });
        expect(batch.selectedRowsCount).toBe(7);

        syncCarbonSelection(table, { selectedCount: 0 });
        expect([batch.active, table.querySelector("cds-table-toolbar-content").hasBatchActions]).toEqual([false, false]);
    });
});

describe("clearRowSelection", () => {
    it("deselects every row and hides the batch actions", async () => {
        const { clearRowSelection } = await import("../controllers/table.js");
        const table = mount(`<cds-table><cds-table-toolbar><cds-table-batch-actions></cds-table-batch-actions></cds-table-toolbar>
            <cds-table-body><cds-table-row selected></cds-table-row><cds-table-row selected data-page-hidden></cds-table-row></cds-table-body></cds-table>`);

        clearRowSelection(table);
        expect([...table.querySelectorAll("cds-table-row")].map(row => [row.selected, row.hasAttribute("selected")])).toEqual([
            [false, false],
            [false, false]
        ]);
        expect(table.querySelector("cds-table-batch-actions").active).toBe(false);
    });
});
