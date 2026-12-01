import { describe, it, expect } from "vitest";
import { render } from "lit";
import { patchMultiSelect } from "../multi-select.js";

// Stand-in for Carbon's element: its `_renderLabel()` shows the label
class FakeMultiSelect {
    _renderLabel() {
        return `label:${this.label}`;
    }
}
patchMultiSelect(FakeMultiSelect);

const labelOf = (props) => {
    const el = Object.assign(new FakeMultiSelect(), { label: "Choose options", filterable: false, _selectedItemsCount: 0 }, props);
    const result = el._renderLabel();
    if (typeof result === "string") return result;
    const host = document.createElement("div");
    render(result, host);
    return host.querySelector("#trigger-label").textContent;
};

describe("multi-select placeholder", () => {
    it("shows the placeholder while nothing is chosen", () => {
        expect(labelOf({})).toBe("label:Choose options");
    });

    it("shows no placeholder next to the count once options are chosen", () => {
        expect(labelOf({ _selectedItemsCount: 2 })).toBe("");
    });

    it("leaves a filterable multi-select's input alone", () => {
        expect(labelOf({ filterable: true, _selectedItemsCount: 2 })).toBe("label:Choose options");
    });

    it("patches only once", () => {
        const before = FakeMultiSelect.prototype._renderLabel;
        patchMultiSelect(FakeMultiSelect);
        expect(FakeMultiSelect.prototype._renderLabel).toBe(before);
    });
});
