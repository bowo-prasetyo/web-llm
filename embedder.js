// The search model (embeddings) for large attached documents, in a worker of
// its own, started by worker.js. Ending this worker is the only way to give
// its memory back (~160 MB): disposing of the model doesn't, because a
// WebAssembly memory never shrinks.
//
// In:  { id, text }
// Out: { ready: true } once the model is loaded, then { id, embedding } or
//      { id, error } for each text
import {
  pipeline,
  env as transformersEnv
} from "./lib/transformers@2.17.2/transformers.min.js";

// The engine Transformers.js runs on, from lib/ too (by default it comes
// from a CDN). One thread, so it always uses the one build kept there.
transformersEnv.backends.onnx.wasm.wasmPaths = new URL("./lib/transformers@2.17.2/", import.meta.url).href;
transformersEnv.backends.onnx.wasm.numThreads = 1;

let model = null;

function loadModel() {
  model ??= pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2").then(loaded => {
    postMessage({ ready: true });
    return loaded;
  }).catch(err => {
    model = null; // try again next time
    throw err;
  });
  return model;
}

self.onmessage = async ({ data: { id, text } }) => {
  try {
    const embed = await loadModel();
    const output = await embed(text, { pooling: "mean", normalize: true });
    postMessage({ id, embedding: Array.from(output.data) });
  } catch (err) {
    postMessage({ id, error: err?.message || "" });
  }
};
