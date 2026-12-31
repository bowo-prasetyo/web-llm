// Reading attached files (documents.js) with the real PDF.js: the text of
// every page, and giving up as soon as there is too much.
import { test, expect } from "../support/fixtures.js";
import { makePdf } from "../support/pdf.js";

test.use({ fakeWorker: true, downloaded: "SmolLM2-135M-Instruct-q0f32-MLC" });

const attach = (page, name, buffer) =>
  page.locator('input[type="file"]').first().setInputFiles({ name, mimeType: name.endsWith(".pdf") ? "application/pdf" : "text/plain", buffer });

async function start(page) {
  await page.goto("/");
  await expect(page.locator(".status-bar")).toContainText("Model loaded successfully");
}

test("a PDF's text is read, page by page", async ({ page }) => {
  await start(page);
  await attach(page, "two.pdf", makePdf(["First page.", "Second page."]));
  await expect(page.locator(".attachment-chip")).toContainText("two.pdf");
  await expect(page.locator(".attachment-meta")).toHaveText(`${"First page.\nSecond page.".length} chars`);
});

test("too much text is refused without reading all of it", async ({ page }) => {
  await start(page);
  const pages = await page.evaluate(async bytes => {
    const { readDocumentText } = await import("/documents.js");
    const lib = await import("/lib/pdfjs-dist@4.4.168/pdf.min.mjs");
    lib.GlobalWorkerOptions.workerSrc = "/lib/pdfjs-dist@4.4.168/pdf.worker.min.mjs";
    let read = 0;
    const pdf = await lib.getDocument({ data: new Uint8Array(bytes) }).promise;
    const pageProxy = Object.getPrototypeOf(await pdf.getPage(1));
    const original = pageProxy.streamTextContent;
    pageProxy.streamTextContent = function (...args) { read++; return original.apply(this, args); };
    const file = new File([new Uint8Array(bytes)], "long.pdf", { type: "application/pdf" });
    const error = await readDocumentText(file, 200).then(() => null, e => e.name);
    return { read, error };
  }, [...makePdf(Array(50).fill("x".repeat(80)))]);
  expect(pages).toEqual({ read: 3, error: "DocumentTooLongError" });

  await attach(page, "long.txt", Buffer.alloc(2_000_000, "word "));
  await expect(page.locator(".status-bar")).toContainText("long.txt is too long. The maximum is 500k characters");
  await expect(page.locator(".attachment-chip")).toHaveCount(0);
});

test("a large text file isn't read at all", async ({ page }) => {
  await start(page);
  const result = await page.evaluate(async () => {
    const { readDocumentText } = await import("/documents.js");
    let read = false;
    const file = { name: "a.txt", type: "text/plain", size: 304, text: async () => { read = true; return ""; } };
    const error = await readDocumentText(file, 100).then(() => null, e => e.name);
    // As many bytes as 100 characters can take is still read
    const ok = await readDocumentText(new File(["語".repeat(100)], "b.txt"), 100);
    return { read, error, length: ok.length };
  });
  expect(result).toEqual({ read: false, error: "DocumentTooLongError", length: 100 });
});

test("a file that isn't a PDF is refused after a look at its start", async ({ page }) => {
  await start(page);
  await attach(page, "fake.pdf", Buffer.from("PK not a pdf"));
  await expect(page.locator(".status-bar")).toContainText("fake.pdf isn't a PDF");
  await expect(page.locator(".attachment-chip")).toHaveCount(0);
});

test("on a phone, a large PDF is refused whatever the setting", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "userAgentData", { get: () => ({ mobile: true }) });
    localStorage.setItem("webllm-settings", JSON.stringify({ model: "SmolLM2-135M-Instruct-q0f32-MLC", maxFileSizeMB: 200, defaultPersona: "friendly", settingsVersion: 2 }));
  });
  await start(page);
  await page.evaluate(() => {
    const file = new File([new Uint8Array(51 * 1024 * 1024)], "big.pdf", { type: "application/pdf" });
    File.prototype.arrayBuffer = () => { throw new Error("must not be read"); };
    const files = new DataTransfer();
    files.items.add(file);
    const input = document.querySelector("input.attach-input");
    input.files = files.files;
    input.dispatchEvent(new Event("change"));
  });
  await expect(page.locator(".status-bar")).toContainText("big.pdf is too large for this device (51.0 MB)");
  await expect(page.locator(".status-bar")).toContainText("the maximum is 50 MB");
});
