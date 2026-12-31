// settings.js: settings from a file or storage get valid types and ranges.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { cleanSettings, SETTING_RANGES } from "../../settings.js";
import { maxDocumentMB, mayExhaustMemory } from "../../documents.js";

const GOOD = {
  model: "M", temperature: 0.7, max_tokens: 256, contextWindowSize: 4096, top_p: 1, frequency_penalty: 0,
  presence_penalty: -0.5, repetition_penalty: 1.1, maxFileSizeMB: 50, settingsVersion: 2, thinking: true,
  defaultPersona: "coder", system_prompt: "Be brief.",
};

test("valid settings come back as they were", () => {
  expect(cleanSettings(GOOD)).toEqual(GOOD);
});

test("numbers out of range become the nearest allowed one", () => {
  expect(cleanSettings({ maxFileSizeMB: 1e9, max_tokens: -5, temperature: 9, contextWindowSize: 1000.4, top_p: 0 }))
    .toEqual({ maxFileSizeMB: 200, max_tokens: 16, temperature: 2, contextWindowSize: 1000, top_p: 0.01 });
});

test("values of the wrong type, and unknown ones, are left out", () => {
  expect(cleanSettings({
    temperature: "hot", max_tokens: null, contextWindowSize: "big", top_p: NaN, repetition_penalty: [1],
    maxFileSizeMB: Infinity, thinking: "yes", system_prompt: 42, model: {}, settingsVersion: "2", other: 1,
  })).toEqual({});
  expect(cleanSettings({ defaultPersona: { a: 1 } })).toEqual({ defaultPersona: "" });
  for (const nothing of [null, undefined, "text", 5, [1]]) expect(cleanSettings(nothing)).toEqual({});
});

test("the ranges are those of the sliders in Settings", () => {
  const app = fs.readFileSync(new URL("../../app.js", import.meta.url), "utf8");
  const sliders = [...app.matchAll(/type="range" min="([^"]+)" max="([^"]+)"[^>]*v-model\.number="settings\.(\w+)"/g)]
    .map(([, min, max, key]) => [key, [Number(min), Number(max)]]);
  expect(Object.fromEntries(sliders)).toEqual(
    Object.fromEntries(Object.entries(SETTING_RANGES).map(([k, [min, max]]) => [k, [min, max]])));
});

test("phones, tablets and computers with little memory read files up to 50 MB", () => {
  expect(maxDocumentMB(200, { mobile: false, memoryGB: 8 })).toBe(200);
  expect(maxDocumentMB(200, {})).toBe(200);
  expect(maxDocumentMB(200, { mobile: true })).toBe(50);
  expect(maxDocumentMB(200, { tablet: true, memoryGB: 8 })).toBe(50);
  expect(maxDocumentMB(200, { memoryGB: 4 })).toBe(50);
  expect(maxDocumentMB(10, { mobile: true })).toBe(10);
});

test("a size over 50 MB gets a warning when the browser doesn't tell the memory", () => {
  expect(mayExhaustMemory(51, {})).toBe(true);
  expect(mayExhaustMemory(50, {})).toBe(false);
  expect(mayExhaustMemory(200, { memoryGB: 8 })).toBe(false); // known
  expect(mayExhaustMemory(200, { mobile: true })).toBe(false); // capped instead
});
