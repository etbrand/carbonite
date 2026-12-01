import { describe, expect, it, vi } from "vitest";
import ComboBox from "../src/components/ComboBox.js";
import Dropdown from "../src/components/Dropdown.js";
import MultiSelect from "../src/components/MultiSelect.js";
import NumberInput from "../src/components/NumberInput.js";
import PasswordInput from "../src/components/PasswordInput.js";
import Select from "../src/components/Select.js";
import TextArea from "../src/components/TextArea.js";
import TextInput from "../src/components/TextInput.js";

// Carbon's `hideLabel`: the label is hidden, but still names the input
const INPUTS = [
    [Select, "cds-select", { options: ["a"] }],
    [Dropdown, "cds-dropdown", { options: ["a"] }],
    [ComboBox, "cds-combo-box", { options: ["a"] }],
    [MultiSelect, "cds-multi-select", { options: ["a"] }],
    [TextInput, "cds-text-input", {}],
    [PasswordInput, "cds-password-input", {}],
    [TextArea, "cds-textarea", {}],
    [NumberInput, "cds-number-input", {}]
];

describe("hide_label", () => {
    it.each(INPUTS)("%o hides its label only when asked", (Component, tag, props) => {
        const shown = render(Component, { label: "Store", setProps: vi.fn(), ...props });
        expect(shown.container.querySelector(tag).hideLabel).toBe(false);

        const hidden = render(Component, { label: "Store", hide_label: true, setProps: vi.fn(), ...props });
        expect(hidden.container.querySelector(tag).hideLabel).toBe(true);
    });
});
