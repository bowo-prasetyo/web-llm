// The third-party code in lib/ (tools/fetch-libraries.js): unchanged files,
// the versions the app asks for, nothing loaded from elsewhere, and a hash
// for each model's program (model-libraries.js).
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { hash } from "../../tools/fetch-libraries.js";
import { MODEL_LIBRARY_HASHES, withLibraryHashes } from "../../model-libraries.js";
import { appModelRecords } from "../support/models.js";

const ROOT = path.resolve(new URL("../..", import.meta.url).pathname);
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
const packages = JSON.parse(read("lib/libraries.json"));
const listed = Object.assign({}, ...Object.values(packages).map(p => p.files));
const APP_CODE = [
  ...fs.readdirSync(ROOT).filter(f => f.endsWith(".js") && f !== "playwright.config.js"),
  "index.html", "id/index.html", "ja/index.html",
];

test("the files in lib/ are the ones listed, unchanged", () => {
  const onDisk = fs.readdirSync(path.join(ROOT, "lib"), { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name !== "libraries.json")
    .map(e => path.relative(path.join(ROOT, "lib"), path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join("/"));
  expect(onDisk.sort()).toEqual(Object.keys(listed).sort());
  for (const [file, expected] of Object.entries(listed)) {
    expect(hash(fs.readFileSync(path.join(ROOT, "lib", file))), file).toBe(expected);
  }
});

test("the app asks only for versions that are there, and for no CDN", () => {
  for (const file of APP_CODE) {
    const source = read(file);
    expect(source, file).not.toMatch(/jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.run/);
    for (const [, folder] of source.matchAll(/\.\/lib\/([\w.-]+@[\w.-]+)\//g)) {
      expect(Object.keys(listed).some(f => f.startsWith(`${folder}/`)), `${file}: lib/${folder}`).toBe(true);
    }
  }
  const saved = [...read("sw.js").matchAll(/"\.\/lib\/([^"]+)"/g)].map(m => m[1]);
  const needed = Object.keys(listed).filter(f => !/LICENSE$|\.wasm$/.test(f));
  expect(saved.sort(), "saved for offline use").toEqual(needed.sort());
});

test("every model the app offers has the hash of its program", async () => {
  const records = await appModelRecords();
  expect(records.length).toBeGreaterThan(50);
  for (const m of withLibraryHashes({ model_list: records }).model_list) {
    expect(m.integrity?.model_lib, m.model_id).toMatch(/^sha384-/);
  }
  const used = new Set(records.map(m => m.model_lib.split("/").pop()));
  expect(Object.keys(MODEL_LIBRARY_HASHES).filter(f => !used.has(f)), "hashes no model uses").toEqual([]);
});

test("a model without a known hash is left as it is", () => {
  const model = { model_id: "x", model_lib: "https://example.com/x.wasm" };
  expect(withLibraryHashes({ a: 1, model_list: [model] })).toEqual({ a: 1, model_list: [model] });
});
