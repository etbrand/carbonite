import { describe, it, expect, vi } from "vitest";
import { mount, fire } from "./helpers.js";

// The Carbon fixes for sliders and date pickers. Their bindings are tested in
// controller-binding.test.js, their controllers in controllers.test.js.
describe("date picker min/max patch", () => {
    it("parses ISO dates as local dates, and nothing else", async () => {
        const { parseISODate } = await import("../date-picker.js");

        const date = parseISODate("2026-11-01");
        expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 10, 1]);
        expect(parseISODate(undefined)).toBeUndefined();
        expect(parseISODate("")).toBeUndefined();
        expect(parseISODate("11/01/2026")).toBeUndefined();
    });

    it("gives Flatpickr Date objects for min and max, leaving other properties to Carbon", async () => {
        const { patchDatePicker } = await import("../date-picker.js");
        const original = vi.fn(() => "original");
        class FakeDatePicker {}
        FakeDatePicker.prototype._setCalendar = original;
        patchDatePicker(FakeDatePicker);
        patchDatePicker(FakeDatePicker); // idempotent

        const picker = Object.assign(new FakeDatePicker(), { minDate: "2026-11-01", maxDate: undefined });
        const calendar = { set: vi.fn() };

        expect(picker._setCalendar("date", calendar)).toBe(calendar);
        const { minDate, maxDate } = calendar.set.mock.calls[0][0];
        expect(minDate).toBeInstanceOf(Date);
        expect(minDate.getMonth()).toBe(10);
        expect(maxDate).toBeUndefined();
        expect(original).not.toHaveBeenCalled();

        expect(picker._setCalendar("value", calendar)).toBe("original");
        expect(original).toHaveBeenCalledTimes(1);
    });
});

describe("range slider patch", () => {
    // A stand-in for Carbon's slider: `_rate`/`_rateUpper` setters move the
    // handles (to whole values, like step = 1), and a 1000px track at x = 0.
    async function makeSlider({ min = 0, max = 1000, value = 200, upper = 800 } = {}) {
        const { patchSlider } = await import("../slider.js");
        const pointermove = vi.fn();
        const click = vi.fn();

        class FakeSlider extends HTMLElement {
            get _rate() { return (this.value - this.min) / (this.max - this.min); }
            set _rate(rate) { this.value = Math.round(this.min + rate * (this.max - this.min)); }
            get _rateUpper() { return (this.unstable_valueUpper - this.min) / (this.max - this.min); }
            set _rateUpper(rate) { this.unstable_valueUpper = Math.round(this.min + rate * (this.max - this.min)); }
        }
        FakeSlider.prototype._handlePointermoveImpl = pointermove;
        FakeSlider.prototype._handleClick = click;
        patchSlider(FakeSlider);
        patchSlider(FakeSlider); // idempotent

        const name = `fake-slider-${Math.random().toString(36).slice(2)}`;
        customElements.define(name, FakeSlider);
        const slider = document.createElement(name);
        Object.assign(slider, { min, max, value, unstable_valueUpper: upper });
        slider._trackNode = Object.assign(document.createElement("div"), { getBoundingClientRect: () => ({ left: 0, width: 1000 }) });
        document.body.replaceChildren(slider);

        const events = [];
        slider.addEventListener("cds-slider-changed", e => events.push(e.detail));
        return { slider, pointermove, click, events };
    }

    it("lets the upper handle be dragged on a slider that isn't 0-100", async () => {
        const { slider, pointermove, events } = await makeSlider();
        slider._draggingUpper = true;

        slider._handlePointermoveImpl({ clientX: 600 });

        expect(slider.unstable_valueUpper).toBe(600);
        expect(events).toEqual([{ value: 600, intermediate: true }]);
        expect(pointermove).not.toHaveBeenCalled();
    });

    it("keeps each handle on its side of the other", async () => {
        const { slider } = await makeSlider();

        slider._draggingUpper = true;
        slider._handlePointermoveImpl({ clientX: 50 });
        expect(slider.unstable_valueUpper).toBe(200);

        slider._draggingUpper = false;
        slider._dragging = true;
        slider._handlePointermoveImpl({ clientX: 950 });
        expect(slider.value).toBe(200);

        slider._handlePointermoveImpl({ clientX: 100 });
        expect(slider.value).toBe(100);
    });

    it("moves the nearer handle on a track click", async () => {
        const { slider, events } = await makeSlider();

        slider._handleClick({ clientX: 700, target: slider });
        expect([slider.value, slider.unstable_valueUpper]).toEqual([200, 700]);

        slider._handleClick({ clientX: 300, target: slider });
        expect([slider.value, slider.unstable_valueUpper]).toEqual([300, 700]);
        expect(events).toEqual([{ value: 700 }, { value: 300 }]);
    });

    it("works for negative ranges", async () => {
        const { slider } = await makeSlider({ min: -100, max: 100, value: -50, upper: 50 });
        slider._draggingUpper = true;

        slider._handlePointermoveImpl({ clientX: 900 }); // 90% of the track

        expect(slider.unstable_valueUpper).toBe(80);
    });

    it("re-points sliders that connected before the patch at the patched handler", async () => {
        const { patchSlider } = await import("../slider.js");
        const original = vi.fn();
        class EarlySlider extends HTMLElement {}
        EarlySlider.prototype._handlePointermoveImpl = original;
        EarlySlider.prototype._handleClick = vi.fn();
        const name = `early-slider-${Math.random().toString(36).slice(2)}`;
        customElements.define(name, EarlySlider);

        // Connected before the patch, as Carbon's upgrade does: its throttled
        // copy calls the original handler
        document.body.innerHTML = `<${name}></${name}>`;
        const early = document.body.firstElementChild;
        early._throttledHandlePointermoveImpl = event => original.call(early, event);

        // The patch looks for cds-slider elements; stand in for that lookup
        const querySelectorAll = document.querySelectorAll;
        document.querySelectorAll = sel => (sel === "cds-slider" ? [early] : querySelectorAll.call(document, sel));
        try {
            patchSlider(EarlySlider);
        } finally {
            document.querySelectorAll = querySelectorAll;
        }

        const patched = vi.spyOn(EarlySlider.prototype, "_handlePointermoveImpl");
        early._throttledHandlePointermoveImpl({ clientX: 1 });
        expect(patched).toHaveBeenCalledTimes(1);
    });

    it("leaves single sliders, handle clicks, and cool-downs to Carbon", async () => {
        const { slider, pointermove, click } = await makeSlider({ upper: null });
        slider._dragging = true;

        slider._handlePointermoveImpl({ clientX: 500 });
        slider._handleClick({ clientX: 500, target: slider });
        expect(pointermove).toHaveBeenCalledTimes(1);
        expect(click).toHaveBeenCalledTimes(1);

        slider.unstable_valueUpper = 800;
        const thumb = document.createElement("div");
        thumb.id = "thumb-upper";
        slider._handleClick({ clientX: 500, target: thumb });
        slider.dragCoolDown = true;
        slider._handleClick({ clientX: 500, target: slider });
        expect(click).toHaveBeenCalledTimes(3);
    });
});

describe("narrow sliders", () => {
    it("lets the track shrink, with one shared stylesheet added once", async () => {
        const { allowNarrow } = await import("../slider.js");
        const slider = document.createElement("cds-slider");
        slider.attachShadow({ mode: "open" });

        allowNarrow(slider);
        allowNarrow(slider);

        const sheets = slider.shadowRoot.adoptedStyleSheets;
        expect(sheets).toHaveLength(1);
        expect([...sheets[0].cssRules].map(rule => rule.cssText).join("")).toContain("min-inline-size");
    });

    it("adds it when Lit creates a slider's shadow root", async () => {
        const { patchSlider } = await import("../slider.js");
        class RootSlider extends HTMLElement {}
        RootSlider.prototype._handlePointermoveImpl = () => {};
        RootSlider.prototype._handleClick = () => {};
        RootSlider.prototype.createRenderRoot = function () { return this.attachShadow({ mode: "open" }); };
        patchSlider(RootSlider);
        const name = `root-slider-${Math.random().toString(36).slice(2)}`;
        customElements.define(name, RootSlider);

        const slider = document.createElement(name);
        const root = slider.createRenderRoot();

        expect(root).toBe(slider.shadowRoot);
        expect(root.adoptedStyleSheets).toHaveLength(1);
    });

    it("skips sliders without a shadow root yet", async () => {
        const { allowNarrow } = await import("../slider.js");
        expect(() => allowNarrow(document.createElement("cds-slider"))).not.toThrow();
    });
});

describe("number boxes in narrow columns", () => {
    // A slider whose contents are `content` px wide in a slider `width` px wide
    function fakeSlider({ width, content, hideTextInput = false }) {
        const slider = document.createElement("div");
        slider.attachShadow({ mode: "open" }).innerHTML = `<div class="cds--slider-container"></div>`;
        const container = slider.shadowRoot.firstElementChild;
        Object.defineProperty(container, "clientWidth", { get: () => slider._width });
        Object.defineProperty(container, "scrollWidth", { get: () => Math.max(slider._width, slider._content) });
        Object.defineProperty(slider, "clientWidth", { get: () => slider._width });
        Object.assign(slider, { _width: width, _content: content, hideTextInput });
        return slider;
    }

    it("hides the boxes while they overflow, and shows them once there's room", async () => {
        const { fitNumberBoxes } = await import("../slider.js");
        const slider = fakeSlider({ width: 190, content: 300 });

        fitNumberBoxes(slider);
        expect(slider.hideTextInput).toBe(true);

        // Without the boxes it fits, but not yet wide enough to bring them back
        Object.assign(slider, { _width: 250, _content: 200 });
        fitNumberBoxes(slider);
        expect(slider.hideTextInput).toBe(true);

        slider._width = 320;
        fitNumberBoxes(slider);
        expect(slider.hideTextInput).toBe(false);
    });

    it("leaves sliders that fit, and boxes the app hid, alone", async () => {
        const { fitNumberBoxes } = await import("../slider.js");

        const fits = fakeSlider({ width: 400, content: 300 });
        fitNumberBoxes(fits);
        expect(fits.hideTextInput).toBe(false);

        const appHid = fakeSlider({ width: 190, content: 300, hideTextInput: true });
        fitNumberBoxes(appHid);
        appHid._width = 600;
        fitNumberBoxes(appHid);
        expect(appHid.hideTextInput).toBe(true);
    });
});

describe("slider drag past its edge", () => {
    const pointer = type => new PointerEvent(type, { bubbles: true });

    async function dragging() {
        const { keepDragOnLeave } = await import("../slider.js");
        const slider = { _dragging: true, _endDrag: vi.fn() };
        const endDrag = slider._endDrag;
        keepDragOnLeave(slider);
        keepDragOnLeave(slider); // idempotent
        return { slider, endDrag };
    }

    it("keeps dragging when the pointer leaves, ending on the next pointerup anywhere", async () => {
        const { slider, endDrag } = await dragging();

        slider._endDrag(pointer("pointerleave"));
        expect(endDrag).not.toHaveBeenCalled();

        document.body.dispatchEvent(pointer("pointerup"));
        expect(endDrag).toHaveBeenCalledTimes(1);

        // Only once
        document.body.dispatchEvent(pointer("pointerup"));
        expect(endDrag).toHaveBeenCalledTimes(1);
    });

    it("ends as Carbon does on a pointerup over the slider, or a leave while not dragging", async () => {
        const { slider, endDrag } = await dragging();

        slider._endDrag(pointer("pointerleave"));
        slider._endDrag(pointer("pointerup"));
        document.body.dispatchEvent(pointer("pointerup"));
        expect(endDrag).toHaveBeenCalledTimes(1);

        slider._dragging = false;
        slider._endDrag(pointer("pointerleave"));
        expect(endDrag).toHaveBeenCalledTimes(2);
    });

    it("ends on a pointercancel too", async () => {
        const { slider, endDrag } = await dragging();

        slider._endDrag(pointer("pointerleave"));
        document.body.dispatchEvent(pointer("pointercancel"));
        expect(endDrag).toHaveBeenCalledTimes(1);
    });
});

describe("date picker calendar placement", () => {
    // The input from `top` to `bottom`, in a container at y = 0
    const rect = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });
    const calendar = height => ({ offsetHeight: height, style: { top: "below" } });

    it("opens the calendar above an input near the bottom of the window", async () => {
        const { placeCalendar } = await import("../date-picker.js");
        const cal = calendar(336);

        placeCalendar(cal, rect(616, 684), rect(0, 0), 1000);
        expect(cal.style.top).toBe("280px");
    });

    it("leaves it below when it fits, or when there's no more room above", async () => {
        const { placeCalendar } = await import("../date-picker.js");

        const fits = calendar(336);
        placeCalendar(fits, rect(100, 140), rect(0, 0), 1000);
        expect(fits.style.top).toBe("below");

        const cramped = calendar(336);
        placeCalendar(cramped, rect(100, 140), rect(0, 0), 300);
        expect(cramped.style.top).toBe("below");
    });
});
