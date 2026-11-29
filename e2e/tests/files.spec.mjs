// The file uploader, used as a user would, in each package's inputs app.
import { expect, test } from "./fixtures.mjs";
import { expectValues, open } from "./helpers.mjs";

test.beforeEach(async ({ page }) => {
    await open(page);
});

const chooser = page => page.locator("cds-file-uploader-button input[type=file]");
const csv = (name, text) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });

test("a file uploader uploads a chosen file, and lists it", async ({ page }) => {
    await chooser(page).setInputFiles(csv("data.csv", "a,b\n1,2\n"));

    await expectValues(page, { upload: "data.csv", upload_text: "a,b\n1,2" });
    await expect(page.locator("cds-file-uploader-item", { hasText: "data.csv" })).toHaveAttribute("state", "complete");
});

test("accept matches extensions in any case, and ignores other files", async ({ page }) => {
    // Carbon's own check was case-sensitive, dropping "DATA.CSV" for ".csv"
    await chooser(page).setInputFiles(csv("DATA.CSV", "x\n"));
    await expectValues(page, { upload: "DATA.CSV", upload_text: "x" });

    await chooser(page).setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
    await page.waitForTimeout(300);
    await expectValues(page, { upload: "DATA.CSV" });
    await expect(page.locator("cds-file-uploader-item", { hasText: "notes.txt" })).toHaveCount(0);
});
