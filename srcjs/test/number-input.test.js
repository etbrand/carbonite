import { describe, it, expect, beforeAll } from "vitest";

let showsNumber, patchNumberInput;

beforeAll(async () => {
    ({ showsNumber, patchNumberInput } = await import("../number-input.js"));
});

// A stand-in for Carbon's number input: render() reads _getInputValue() for
// the <input>'s text, which Carbon takes from its stored value
function makeNumberInput() {
    class FakeNumberInput {
        constructor() {
            this.type = "number";
            this._value = "";
            this._input = { value: "" };
        }

        _getInputValue() {
            return this._value;
        }
    }
    patchNumberInput(FakeNumberInput);
    return new FakeNumberInput();
}

describe("showsNumber", () => {
    it("matches the same number, however it's written", () => {
        expect(showsNumber("4", "4")).toBe(true);
        expect(showsNumber("4.50", "4.5")).toBe(true);
        expect(showsNumber("4", "4.5")).toBe(false);
    });

    it("matches empty only to empty (or unfinished input, which reads as empty)", () => {
        expect(showsNumber("", "")).toBe(true);
        expect(showsNumber("", null)).toBe(true);
        expect(showsNumber("0", "")).toBe(false);
        expect(showsNumber("", "0")).toBe(false);
    });
});

describe("number input patch", () => {
    it("hands Lit the text it wrote last when the input already shows the number", () => {
        const el = makeNumberInput();

        // The user typed "4.5": rendered as is
        el._value = "4.5";
        el._input.value = "4.5";
        expect(el._getInputValue()).toBe("4.5");

        // Backspace: the input shows "4." (read as "4"), Carbon stores "4".
        // Writing "4" would drop the "." and move the caret, so Lit gets
        // "4.5" again and writes nothing.
        el._value = "4";
        el._input.value = "4";
        expect(el._getInputValue()).toBe("4.5");

        // Backspace again ("4"), then again (""): still nothing to write
        expect(el._getInputValue()).toBe("4.5");
        el._value = "";
        el._input.value = "";
        expect(el._getInputValue()).toBe("4.5");
    });

    it("writes a different number, e.g. from a callback or the step buttons", () => {
        const el = makeNumberInput();
        el._value = "4";
        el._input.value = "4";
        el._getInputValue();

        el._value = "7";
        expect(el._getInputValue()).toBe("7");
        el._input.value = "7";

        // and clearing it from a callback empties the input
        el._value = "";
        expect(el._getInputValue()).toBe("");
    });

    it("leaves a typed minus sign alone", () => {
        const el = makeNumberInput();
        el._value = "3";
        el._input.value = "3";
        el._getInputValue();

        // The user deleted "3" and typed "-": the input reads as ""
        el._value = "";
        el._input.value = "";
        expect(el._getInputValue()).toBe("3");
    });

    it("doesn't change text-type number inputs (Carbon formats those itself)", () => {
        const el = makeNumberInput();
        el.type = "text";
        el._value = "4.5";
        el._getInputValue();
        el._value = "4";
        el._input.value = "4";

        expect(el._getInputValue()).toBe("4");
    });

    it("patches a class only once", () => {
        class Twice {
            _getInputValue() {
                return "x";
            }
        }
        patchNumberInput(Twice);
        const once = Twice.prototype._getInputValue;
        patchNumberInput(Twice);

        expect(Twice.prototype._getInputValue).toBe(once);
    });
});
