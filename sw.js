// Service worker: makes the app work offline and installable.
//
// - The app's own files: network first (so updates arrive on the next
//   visit), falling back to the saved copy when offline or slow.
// - The libraries in lib/ (the version is in the path, so a file never
//   changes): saved on install and served from the cache first.
// - The fonts are the app's own files (fonts/), saved with the shell.
// - Model weights and model libraries (Hugging Face, GitHub) are NOT
//   handled here: WebLLM and Transformers.js already keep them in the
//   browser's cache, and saving them twice would double several GB.

const SHELL_CACHE = "webllm-shell-v1";
const LIB_CACHE = "webllm-libs-v2";
const KNOWN_CACHES = [SHELL_CACHE, LIB_CACHE];

const SHELL_FILES = [
  "./",
  "./index.html",
  // Each language's own page (tools/build-pages.js); one per language
  // other than English in i18n.js's SUPPORTED_LOCALES
  "./id/index.html",
  "./ja/index.html",
  "./app.js",
  "./theme.js",
  "./worker.js",
  "./embedder.js",
  "./style.css",
  "./personas.js",
  "./markdown.js",
  "./quality.js",
  "./context.js",
  "./picker.js",
  "./chatstore.js",
  "./attachments.js",
  "./documents.js",
  "./chatimport.js",
  "./settings.js",
  "./model-libraries.js",
  "./pace.js",
  "./version.js",
  "./crash.js",
  "./storage.js",
  "./status.js",
  "./i18n.js",
  "./locales/en.js",
  "./locales/id.js",
  "./locales/ja.js",
  "./fonts/dm-mono-300-latin-ext.woff2",
  "./fonts/dm-mono-300-latin.woff2",
  "./fonts/dm-mono-400-italic-latin-ext.woff2",
  "./fonts/dm-mono-400-italic-latin.woff2",
  "./fonts/dm-mono-400-latin-ext.woff2",
  "./fonts/dm-mono-400-latin.woff2",
  "./fonts/dm-mono-500-latin-ext.woff2",
  "./fonts/dm-mono-500-latin.woff2",
  "./fonts/dm-sans-latin-ext.woff2",
  "./fonts/dm-sans-latin.woff2",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/hearth.svg",
];

// The search model's engine (lib/transformers@…/*.wasm, 10 MB) isn't here:
// it is saved on first use, when a large document is attached.
const LIBS = [
  "./lib/vue@3.5.44/vue.global.prod.js",
  "./lib/vue-router@4.6.4/vue-router.global.prod.js",
  "./lib/marked@18.1.1/marked.umd.js",
  "./lib/dompurify@3.4.17/purify.min.js",
  "./lib/highlight.js@11.12.0/highlight.min.js",
  "./lib/pdfjs-dist@4.4.168/pdf.min.mjs",
  "./lib/pdfjs-dist@4.4.168/pdf.worker.min.mjs",
  "./lib/web-llm@0.2.84/index.js",
  "./lib/transformers@2.17.2/transformers.min.js",
];

const libUrl = file => new URL(file, self.registration.scope).href;

// A file in lib/<name>@<version>/, so a saved copy never goes stale.
function isLibrary(url) {
  const folder = new URL("./lib/", self.registration.scope);
  return url.origin === folder.origin && url.pathname.startsWith(folder.pathname) &&
    /^[^/]+@\d[^/]*\//.test(url.pathname.slice(folder.pathname.length));
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    // cache: "reload" skips the HTTP cache so the saved copy is current
    await shell.addAll(SHELL_FILES.map(u => new Request(u, { cache: "reload" })));

    const libs = await caches.open(LIB_CACHE);
    await Promise.all(LIBS.map(async file => {
      const url = libUrl(file);
      if (await libs.match(url)) return;
      try {
        const res = await fetch(url);
        if (res.ok) await libs.put(url, res);
      } catch (err) {
        // Saved on first use instead (the runtime handler below)
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith("webllm-") && !KNOWN_CACHES.includes(name) &&
          (name.includes("shell") || name.includes("libs"))) {
        await caches.delete(name);
      }
    }
    await self.clients.claim();
  })());
});

// Network first with a timeout; the saved copy when offline or too slow.
async function networkFirst(request, cacheKey) {
  const cache = await caches.open(SHELL_CACHE);
  const network = fetch(request).then(res => {
    if (res.ok) cache.put(cacheKey, res.clone());
    return res;
  });
  network.catch(() => {}); // a late failure after the timeout is expected offline
  const timeout = new Promise(resolve => setTimeout(resolve, 4000, null));
  try {
    const res = await Promise.race([network, timeout]);
    if (res) return res;
  } catch {}
  const cached = await cache.match(cacheKey, { ignoreSearch: true });
  if (cached) return cached;
  return network; // nothing saved: wait for the network (or fail)
}

// "./ja/index.html" for /web-llm/ja/ (or /web-llm/ja/index.html), if that
// page is one of the saved files; "./index.html" for any other page
function savedPageFor(url) {
  const rest = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  const folder = rest.split("/")[0];
  const page = `./${folder}/index.html`;
  return rest.startsWith(folder + "/") && SHELL_FILES.includes(page) ? page : "./index.html";
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request.url);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) cache.put(request.url, res.clone());
  return res;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (isLibrary(url)) {
    event.respondWith(cacheFirst(request, LIB_CACHE));
    return;
  }

  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
    // Page loads (any path in scope) use the saved index.html offline:
    // the language's own page for /<code>/, the main page otherwise
    const key = request.mode === "navigate"
      ? new URL(savedPageFor(url), self.registration.scope).href
      : url.origin + url.pathname;
    event.respondWith(networkFirst(request, key));
    return;
  }

  // Everything else (model weights, model libraries) goes to the network
  // untouched; WebLLM and Transformers.js cache those themselves.
});

// The app asks whether everything needed to start offline is saved.
self.addEventListener("message", event => {
  if (event.data?.type !== "offline-status") return;
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    const libs = await caches.open(LIB_CACHE);
    const shellOk = (await Promise.all(SHELL_FILES.map(u => shell.match(new URL(u, self.registration.scope).href)))).every(Boolean);
    const libsOk = (await Promise.all(LIBS.map(file => libs.match(libUrl(file))))).every(Boolean);
    event.source?.postMessage({ type: "offline-status", ready: shellOk && libsOk, shellOk, libsOk });
  })());
});
