import { describe, it, expect, vi } from "vitest";
import "../bindings/carbon-disclosure.js";
import { mount, fire } from "./helpers.js";

describe.each([
    ["carbon.expandableTile", "cds-expandable-tile", "expanded", "cds-expandable-tile-toggled"],
    ["carbon.accordionItem", "cds-accordion-item", "open", "cds-accordion-item-toggled"]
])("%s", (name, tag, property, event) => {
    const binding = getBinding(name);

    it(`finds ${tag} elements with an id`, () => {
        mount(`<div><${tag} id="one"></${tag}><${tag}></${tag}></div>`);

        const found = binding.find(document.body);
        expect(found.length).toBe(1);
        expect(found[0].id).toBe("one");
    });

    it(`reads \`${property}\` as TRUE/FALSE, from the attribute before Carbon upgrades it`, () => {
        expect(binding.getValue(mount(`<${tag} id="x" ${property}></${tag}>`))).toBe(true);

        const el = mount(`<${tag} id="x"></${tag}>`);
        expect(binding.getValue(el)).toBe(false);
        el[property] = true;
        expect(binding.getValue(el)).toBe(true);
    });

    it(`notifies Shiny on ${event}`, () => {
        const el = mount(`<${tag} id="x"></${tag}>`);
        const callback = vi.fn();
        binding.subscribe(el, callback);

        fire(el, event);
        expect(callback).toHaveBeenCalledWith(false);

        binding.unsubscribe(el);
        fire(el, event);
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it(`sets \`${property}\` from its update function's message`, () => {
        const el = mount(`<${tag} id="x"></${tag}>`);
        const callback = vi.fn();
        binding.subscribe(el, callback);

        binding.receiveMessage(el, { [property]: true });
        expect(el[property]).toBe(true);
        expect(binding.getValue(el)).toBe(true);
        expect(callback).toHaveBeenCalledTimes(1);

        binding.receiveMessage(el, { [property]: false });
        expect(binding.getValue(el)).toBe(false);
    });
});
