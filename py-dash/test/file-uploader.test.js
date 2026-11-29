import { describe, expect, it, vi } from "vitest";
import FileUploader from "../src/components/FileUploader.js";

// Carbon isn't loaded: the tests fire the event its chooser fires after the
// user picks files
const choose = async (el, files, type = "cds-file-uploader-button-changed") => {
    await act(async () => {
        const chooser = el.querySelector("cds-file-uploader-button, cds-file-uploader-drop-container");
        chooser.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail: { addedFiles: files } }));
        // Let FileReader finish
        await new Promise(resolve => setTimeout(resolve, 20));
    });
};
const file = (name, text = "a,b\n1,2", type = "text/csv") => new File([text], name, { type, lastModified: 1_700_000_000_000 });
const items = container => [...container.querySelectorAll("cds-file-uploader-item")];
const states = container => items(container).map(item => [item.textContent, item.getAttribute("state"), item.hasAttribute("invalid")]);

describe("FileUploader", () => {
    it("renders Carbon's uploader with a button, or a drop area", () => {
        const { container } = render(FileUploader, {
            id: "data",
            label: "Upload data",
            description: "CSV only",
            accept: [".csv", "text/csv"],
            button_kind: "secondary",
            size: "sm",
            setProps: vi.fn()
        });
        const el = container.querySelector("cds-file-uploader#data");
        const button = el.querySelector("cds-file-uploader-button");

        expect([el.getAttribute("label-title"), el.getAttribute("label-description")]).toEqual(["Upload data", "CSV only"]);
        expect([button.getAttribute("accept"), button.getAttribute("button-kind"), button.getAttribute("size"), button.textContent]).toEqual([
            ".csv,text/csv",
            "secondary",
            "sm",
            "Add file"
        ]);
        expect(button.hasAttribute("multiple")).toBe(false);

        const drop = render(FileUploader, { drop_zone: true, multiple: true, disabled: true, setProps: vi.fn() });
        const area = drop.container.querySelector("cds-file-uploader-drop-container");
        expect(area.textContent).toBe("Drag and drop files here or click to upload");
        expect([area.hasAttribute("multiple"), area.hasAttribute("disabled")]).toEqual([true, true]);
    });

    it("reports a chosen file like dcc.Upload, and lists it as complete", async () => {
        const setProps = vi.fn();
        const { container } = render(FileUploader, { setProps });

        await choose(container.querySelector("cds-file-uploader"), [file("a.csv")]);

        expect(setProps).toHaveBeenCalledWith({
            contents: `data:text/csv;base64,${btoa("a,b\n1,2")}`,
            filename: "a.csv",
            last_modified: 1_700_000_000
        });
        expect(states(container)).toEqual([["a.csv", "complete", false]]);
    });

    it("reports lists with `multiple`, replacing the previous choice", async () => {
        const setProps = vi.fn();
        const { container } = render(FileUploader, { multiple: true, setProps });
        const el = container.querySelector("cds-file-uploader");

        await choose(el, [file("a.csv"), file("b.csv")]);
        expect(setProps.mock.calls[0][0].filename).toEqual(["a.csv", "b.csv"]);
        expect(setProps.mock.calls[0][0].contents).toHaveLength(2);

        await choose(el, [file("c.csv")]);
        expect(setProps.mock.calls[1][0].filename).toEqual(["c.csv"]);
        expect(states(container)).toEqual([["c.csv", "complete", false]]);
    });

    it("lists files over max_size with an error, without reporting them, and lets the user close them", async () => {
        const setProps = vi.fn();
        const { container } = render(FileUploader, { multiple: true, max_size: 10, setProps });
        const el = container.querySelector("cds-file-uploader");

        await choose(el, [file("small.csv", "1"), file("big.csv", "x".repeat(2048))]);
        expect(setProps).toHaveBeenCalledWith(expect.objectContaining({ filename: ["small.csv"] }));
        expect(states(container)).toEqual([
            ["small.csv", "complete", false],
            ["big.csv", "edit", true]
        ]);
        expect(items(container)[1].getAttribute("error-body")).toBe("The file is larger than 10 bytes.");

        await act(async () => {
            items(container)[1].dispatchEvent(new CustomEvent("cds-file-uploader-item-deleted", { bubbles: true, composed: true }));
        });
        expect(states(container)).toEqual([["small.csv", "complete", false]]);
    });

    it("reports nothing when every file is too big", async () => {
        const setProps = vi.fn();
        const { container } = render(FileUploader, { max_size: 1024 * 1024, setProps });

        await choose(container.querySelector("cds-file-uploader"), [new File([new Uint8Array(2 * 1024 * 1024)], "huge.bin")]);
        expect(setProps).not.toHaveBeenCalled();
        expect(items(container)[0].getAttribute("error-body")).toBe("The file is larger than 1.0 MB.");
    });

    it("clears the list when a callback sets contents to None", async () => {
        const setProps = vi.fn();
        const { container, rerender } = render(FileUploader, { setProps });

        await choose(container.querySelector("cds-file-uploader"), [file("a.csv")]);
        rerender({ ...setProps.mock.calls[0][0], setProps });
        expect(items(container)).toHaveLength(1);

        rerender({ contents: null, setProps });
        expect(items(container)).toHaveLength(0);
    });
});
