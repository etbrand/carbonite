import { describe, it, expect, vi } from "vitest";
import "../bindings/carbon-tabs.js";
import { mount, fire } from "./helpers.js";

describe("carbon.tabs", () => {
    const binding = getBinding("carbon.tabs");
    const make = () => mount(`<cds-tabs id="t"><cds-tab value="a"></cds-tab><cds-tab value="b"></cds-tab></cds-tabs>`);

    it("finds tabs with an id", () => {
        mount(`<div><cds-tabs id="one"></cds-tabs><cds-tabs></cds-tabs></div>`);

        expect(binding.find(document.body).length).toBe(1);
    });

    it("reads the selected tab's value, or null", () => {
        const el = make();
        expect(binding.getValue(el)).toBeNull();

        el.value = "b";
        expect(binding.getValue(el)).toBe("b");
    });

    it("notifies Shiny on cds-tabs-selected", () => {
        const el = make();
        const callback = vi.fn();
        binding.subscribe(el, callback);

        fire(el, "cds-tabs-selected");
        expect(callback).toHaveBeenCalledWith(false);

        binding.unsubscribe(el);
        fire(el, "cds-tabs-selected");
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it("selects a tab from update_carbon_tabs()", () => {
        const el = make();
        const callback = vi.fn();
        binding.subscribe(el, callback);

        binding.receiveMessage(el, { value: "b" });
        expect(el.value).toBe("b");
        expect(callback).toHaveBeenCalledTimes(1);
    });
});
