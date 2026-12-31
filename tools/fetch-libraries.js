// Puts the third-party libraries the app runs in lib/, so everything that
// runs in the page is served from the app's own address, not from a CDN.
//
//   lib/<name>@<version>/…  files copied unchanged from the npm package,
//                           with its license
//
// lib/libraries.json lists each package with its npm integrity hash, and
// each file with its sha384. tests/unit/libraries.spec.js checks that the
// files on disk match.
//
// Usage: npm run libraries
// To update one: change its version below, run this, and change the version
// in index.html, worker.js, documents.js and sw.js (the test says where).
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LIBRARIES = [
  { npm: "vue", version: "3.5.44", files: ["dist/vue.global.prod.js"] },
  { npm: "vue-router", version: "4.6.4", files: ["dist/vue-router.global.prod.js"] },
  { npm: "marked", version: "18.1.1", files: ["lib/marked.umd.js"] },
  { npm: "dompurify", version: "3.4.17", files: ["dist/purify.min.js"] },
  { npm: "@highlightjs/cdn-assets", as: "highlight.js", version: "11.12.0", files: ["highlight.min.js"] },
  { npm: "pdfjs-dist", version: "4.4.168", files: ["build/pdf.min.mjs", "build/pdf.worker.min.mjs"] },
  { npm: "@mlc-ai/web-llm", version: "0.2.84", files: ["lib/index.js"] },
  // The .wasm is the engine Transformers.js runs on (ONNX Runtime). Of its
  // four builds, browsers with WebGPU use this one (see worker.js).
  { npm: "@xenova/transformers", version: "2.17.2", files: ["dist/transformers.min.js", "dist/ort-wasm-simd.wasm"] },
];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "lib");
const MANIFEST = path.join(LIB, "libraries.json");

export const hash = (body, algorithm = "sha384") =>
  `${algorithm}-${crypto.createHash(algorithm).update(body).digest("base64")}`;

const read = file => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {});

function fetchLibraries() {
  const known = read(MANIFEST);
  const manifest = {};
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hearth-lib-"));
  try {
    for (const { npm, as = npm.split("/").pop(), version, files } of LIBRARIES) {
      const spec = `${npm}@${version}`;
      const [{ filename }] = JSON.parse(execFileSync(
        "npm", ["pack", spec, "--json", "--ignore-scripts", "--pack-destination", tmp], { cwd: tmp, encoding: "utf8" }));
      const tarball = path.join(tmp, path.basename(filename));
      const integrity = hash(fs.readFileSync(tarball), "sha512");
      // A published version never changes: a different hash is not the package
      // that was reviewed
      if (known[spec] && known[spec].integrity !== integrity) {
        throw new Error(`${spec}: the package changed (${integrity}, was ${known[spec].integrity})`);
      }
      const folder = `${as}@${version}`;
      fs.mkdirSync(path.join(LIB, folder), { recursive: true });
      manifest[spec] = { integrity, files: {} };
      for (const file of [...files, "LICENSE"]) {
        const body = execFileSync("tar", ["-xzOf", tarball, `package/${file}`], { maxBuffer: 1 << 26 });
        const rel = `${folder}/${path.basename(file)}`;
        fs.writeFileSync(path.join(LIB, rel), body);
        manifest[spec].files[rel] = hash(body);
      }
      console.log(`lib/${folder}`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");

  const kept = new Set(Object.values(manifest).flatMap(m => Object.keys(m.files).map(f => f.split("/")[0])));
  for (const e of fs.readdirSync(LIB, { withFileTypes: true })) {
    if (e.isDirectory() && !kept.has(e.name)) console.log(`No longer used, delete it: lib/${e.name}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) fetchLibraries();
