// Prints the entries of MODEL_LIBRARY_HASHES (model-libraries.js) for the
// WebLLM version worker.js uses, from a clone of the repository the files
// are published in:
//
//   git clone --depth 1 https://github.com/mlc-ai/binary-mlc-llm-libs <folder>
//   node tools/hash-model-libraries.js <folder>
import fs from "node:fs";
import path from "node:path";
import { hash } from "./fetch-libraries.js";
import { appModelRecords } from "../tests/support/models.js";

const clone = process.argv[2];
if (!clone) {
  console.error("Usage: node tools/hash-model-libraries.js <clone of mlc-ai/binary-mlc-llm-libs>");
  process.exit(1);
}

const libraries = new Set((await appModelRecords()).map(m => m.model_lib.split("/main/")[1]));
for (const file of [...libraries].sort()) {
  console.log(`  "${path.basename(file)}": "${hash(fs.readFileSync(path.join(clone, file)))}",`);
}
