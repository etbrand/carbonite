import { describe, it, expect } from "vitest";
import { patchSelect, syncTitle } from "../select-title.js";

// Stand-in for Carbon's select: a shadow root with the native <select> its
// render() would draw, with Carbon's `title` of the value (an index)
class FakeSelect extends HTMLElement {
    render(options, chosen) {
        if (!this.shadowRoot) this.attachShadow({ mode: "open" });
        this.shadowRoot.innerHTML = `<select title="${chosen}">${options}</select>`;
        this.shadowRoot.querySelector("select").value = chosen;
        this.updated();
    }
}
customElements.define("fake-select", FakeSelect);
patchSelect(FakeSelect);

const titleOf = el => el.shadowRoot.querySelector("select").getAttribute("title");

describe("select hover text", () => {
    it("is the chosen option's label, not its index", () => {
        const el = document.createElement("fake-select");
        el.render(`<option value="0">Alpha</option><option value="1">Gamma, Delta</option>`, "1");

        expect(titleOf(el)).toBe("Gamma, Delta");
    });

    it("follows a new choice", () => {
        const el = document.createElement("fake-select");
        el.render(`<option value="0">Alpha</option><option value="1">Beta</option>`, "0");
        el.render(`<option value="0">Alpha</option><option value="1">Beta</option>`, "1");

        expect(titleOf(el)).toBe("Beta");
    });

    it("is gone while the placeholder shows", () => {
        const el = document.createElement("fake-select");
        el.render(`<option disabled hidden value="ph">Choose</option><option value="0">Alpha</option>`, "ph");

        expect(titleOf(el)).toBeNull();
    });

    it("leaves a select without its shadow root alone, and patches only once", () => {
        expect(() => syncTitle(document.createElement("div"))).not.toThrow();

        const before = FakeSelect.prototype.updated;
        patchSelect(FakeSelect);
        expect(FakeSelect.prototype.updated).toBe(before);
    });
});
