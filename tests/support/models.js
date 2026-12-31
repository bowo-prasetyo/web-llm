// The model lists and sizes from the real worker.js, so test doubles stay
// in sync with the app.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function literal(source, name, open, close) {
  const start = source.indexOf(open, source.indexOf(name));
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === open) depth++;
    else if (source[i] === close && --depth === 0) {
      return Function(`"use strict"; return (${source.slice(start, i + 1)});`)();
    }
  }
  throw new Error(`${name} not found in worker.js`);
}

export function workerModels() {
  const src = fs.readFileSync(path.join(ROOT, "worker.js"), "utf8");
  const sizes = literal(src, "const MODEL_SIZES_MB", "{", "}");
  const alternatives = literal(src, "const F32_ALTERNATIVES_MB", "{", "}");
  const models = literal(src, "const AVAILABLE_MODELS", "[", "]");
  const downloadSizes = literal(src, "const DOWNLOAD_SIZES_MB", "{", "}");
  return { models, altModels: Object.keys(alternatives), sizes: { ...sizes, ...alternatives }, downloadSizes };
}

// WebLLM's own entry for each model the app offers, by the copy of WebLLM
// worker.js imports
export async function appModelRecords() {
  const src = fs.readFileSync(path.join(ROOT, "worker.js"), "utf8");
  const file = src.match(/"\.\/(lib\/web-llm@[^"]+)"/)[1];
  const { prebuiltAppConfig } = await import(path.join(ROOT, file));
  const { models, altModels } = workerModels();
  return [...new Set([...models, ...altModels])].map(id => {
    const record = prebuiltAppConfig.model_list.find(m => m.model_id === id);
    if (!record) throw new Error(`WebLLM has no model ${id}`);
    return record;
  });
}
