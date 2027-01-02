// Attaching documents on a phone, where the model, the PDF reader and the
// search model together can need more memory than there is (the real
// worker.js and PDF.js, a scripted WebLLM).
import { test, expect, sent, clearSent, seedStorage, readStorage, engineRequests, attachText, readAttachments } from "../support/fixtures.js";
import { makePdf } from "../support/pdf.js";

const M = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";
// Requested each time the search model's worker (embedder.js) starts.
// Playwright doesn't see that worker's own script, started by a worker.
const SEARCH_LIBRARY = /\/lib\/transformers@[^/]+\/transformers\.min\.js$/;
const chip = page => page.locator(".attachment-chip");
const creates = page => page.evaluate(() => window.__calls.filter(c => c.kind === "create").length);
const lastQuestion = async page => (await engineRequests(page)).at(-1).messages.at(-1).content;
const loaded = page => expect(page.locator(".status-bar")).toContainText("Model loaded successfully");

// ~3,200 characters, so it is indexed
const LINES = Array.from({ length: 40 }, (_, i) => i === 31
  ? "The secret launch code for the rocket is PURPLE-42, says the captain of it."
  : `Paragraph ${i} is about growing tomatoes, watering plants and garden soil.`);
const attachPdf = (page, buffer = makePdf(LINES)) =>
  page.setInputFiles("input.attach-input", { name: "manual.pdf", mimeType: "application/pdf", buffer });

// On a phone Enter is a new line, so use the button
async function ask(page, text) {
  const before = (await engineRequests(page)).length;
  await page.fill(".footer textarea", text);
  await page.click(".send-btn");
  await expect.poll(async () => (await engineRequests(page)).length).toBe(before + 1);
  await expect(page.locator(".message.assistant").last()).toContainText("Echo:");
}

async function start(page, items = {}) {
  const searchModels = [];
  page.context().on("request", r => { if (SEARCH_LIBRARY.test(r.url())) searchModels.push(r.url()); });
  await seedStorage(page, {
    "webllm-settings": { model: M, contextWindowSize: 4096, max_tokens: 256, defaultPersona: "friendly", settingsVersion: 2 },
    "webllm-cached-models": [M],
    "webllm-model-health": { [M]: { ok: true } },
    ...items,
  });
  await page.goto("/");
  await loaded(page);
  await page.waitForTimeout(300);
  return searchModels;
}

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  });

  test("a PDF is read and indexed with no model loaded, which then comes back", async ({ page }) => {
    const searchModels = await start(page);
    await ask(page, "hello");
    await clearSent(page);
    await attachPdf(page);
    await expect(page.locator(".upload-btn")).toBeDisabled();
    await expect(chip(page).locator(".attachment-meta")).toHaveText("2.9K chars", { timeout: 15_000 });
    await loaded(page);
    await expect(page.locator(".upload-btn")).toBeEnabled();
    expect(await creates(page)).toBe(1); // since clearSent: loaded again, once

    // Indexed first, by a worker without a model; then the model was loaded
    const messages = (await sent(page)).filter(m => ["set-attachments", "set-config", "restore-history"].includes(m.type));
    expect(messages.map(m => m.type)).toEqual(["set-attachments", "set-config", "restore-history", "set-attachments"]);
    expect(messages[0]).toMatchObject({ saveMemory: true, docs: [{ chunks: null }] });
    expect(messages[3].docs[0].chunks.length).toBeGreaterThan(1);
    expect(messages[2].history.map(m => m.content)).toEqual(["hello", "Echo: hello"]); // the chat goes on
    expect((await readAttachments(page))[0].chunks.length).toBeGreaterThan(1);
    expect(await page.evaluate(() => localStorage.getItem("webllm-pending"))).toBeNull();
    expect(searchModels).toHaveLength(1);

    // The question: only the matching part, though all of it would fit; the
    // search model was ended after indexing, so it is started again
    await ask(page, "What is the secret launch code for the rocket?");
    const q = await lastQuestion(page);
    expect(q).toContain("PURPLE-42");
    expect(q).not.toContain("Paragraph 1 is");
    expect(q.length).toBeLessThan(2300);
    expect(searchModels).toHaveLength(2);
  });

  test("a PDF that can't be read brings the model back too", async ({ page }) => {
    await start(page);
    await clearSent(page);
    await attachPdf(page, Buffer.from("%PDF-1.4 broken"));
    await expect.poll(() => creates(page)).toBe(1);
    await loaded(page);
    await expect(chip(page)).toHaveCount(0);
    await page.locator(".confirm-dialog").getByRole("button").click();
    await ask(page, "hello");
    await expect(page.locator(".message.assistant").last()).toContainText("Echo: hello");
  });

  for (const [why, pdf, message] of [
    ["has no text", () => makePdf([""]), "No text found in manual.pdf"],
    ["has too much text", () => makePdf(Array(6300).fill("x".repeat(80))), "manual.pdf is too long"],
    ["is damaged", () => Buffer.from("%PDF-1.4 broken"), "manual.pdf"],
  ]) {
    test(`a PDF that ${why} says so, also once the model is back`, async ({ page }) => {
      await start(page);
      await clearSent(page);
      await attachPdf(page, pdf());
      await expect.poll(() => creates(page), { timeout: 30_000 }).toBe(1);
      await loaded(page);
      const dialog = page.locator(".confirm-dialog");
      await expect(dialog).toContainText("The document wasn't attached");
      await expect(dialog).toContainText(message);
      await dialog.getByRole("button").click();
      await expect(dialog).toHaveCount(0);
      await expect(chip(page)).toHaveCount(0);
    });
  }

  test("removing the PDF while it is indexed brings the model back", async ({ page }) => {
    await start(page);
    await page.context().route(SEARCH_LIBRARY, () => {}); // never answers
    await clearSent(page);
    await attachPdf(page);
    await expect(chip(page).locator(".attachment-meta")).toContainText("Indexing");
    expect(await creates(page)).toBe(0);
    await chip(page).locator(".attachment-remove").click();
    await expect.poll(() => creates(page)).toBe(1);
    await loaded(page);
  });

  test("a text file doesn't interrupt the model", async ({ page }) => {
    await start(page);
    await clearSent(page);
    await attachText(page, "notes.txt", LINES.join("\n"));
    await expect(chip(page).locator(".attachment-meta")).toHaveText("2.9K chars", { timeout: 15_000 });
    expect(await creates(page)).toBe(0);
  });

  test("a page that closed while reading a file is explained; the model still loads", async ({ page }) => {
    await start(page, { "webllm-pending": { model: "manual.pdf", phase: "reading", ts: 1 } });
    const dialog = page.locator(".confirm-dialog");
    await expect(dialog).toContainText("The page closed unexpectedly");
    await expect(dialog).toContainText("manual.pdf");
    await expect(dialog).toContainText("closed while reading this file");
    await expect(dialog.getByRole("button")).toHaveCount(1);
    await dialog.getByRole("button").click();
    await expect(dialog).toHaveCount(0);
    expect(await readStorage(page, "webllm-model-crashes")).toBeNull();
  });
});

test("on a computer the model stays loaded, and a document that fits goes in whole", async ({ page }) => {
  const searchModels = await start(page);
  await clearSent(page);
  await attachPdf(page);
  await expect(chip(page).locator(".attachment-meta")).toHaveText("2.9K chars", { timeout: 15_000 });
  await ask(page, "What is the secret launch code for the rocket?");
  expect(await creates(page)).toBe(0);
  expect(await lastQuestion(page)).toContain("Paragraph 1 is");
  expect(searchModels).toHaveLength(1);
});

test("a model known to be slow gets only the matching part", async ({ page }) => {
  await start(page, { "webllm-model-speed": { [M]: { wps: 1, source: "reply" } } });
  await attachText(page, "notes.txt", LINES.join("\n"));
  await expect(chip(page).locator(".attachment-meta")).toHaveText("2.9K chars", { timeout: 15_000 });
  await ask(page, "What is the secret launch code for the rocket?");
  const q = await lastQuestion(page);
  expect(q).toContain("PURPLE-42");
  expect(q).not.toContain("Paragraph 1 is");
});
