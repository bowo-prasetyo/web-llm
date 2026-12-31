// Reading the text of a document someone attaches: PDFs with PDF.js
// (loaded the first time it's needed), anything else as plain text.
//
// The length limit applies while reading, so a file with far more text than
// the app accepts is given up early instead of filling the memory first
// (on phones the browser would close the page).
//
// PDF.js needs the whole file in memory, whatever is in it (reading it in
// parts was tried: it asks for every part, and reserves the full size
// first). So a PDF's size has to be limited before it is read.
import { MAX_ATTACHMENT_CHARS } from "./attachments.js";

const PDFJS = "./lib/pdfjs-dist@4.4.168/";

export class DocumentTooLongError extends Error {
  constructor() {
    super("The document has more text than the app accepts");
    this.name = "DocumentTooLongError";
  }
}

export class NotPdfError extends Error {
  constructor() {
    super("The file is not a PDF");
    this.name = "NotPdfError";
  }
}

// The largest file (MB) to read: the one chosen in Settings, but no more
// than this on phones, tablets and computers with little memory.
export const SMALL_DEVICE_MAX_MB = 50;

export function maxDocumentMB(chosenMB, { mobile = false, tablet = false, memoryGB } = {}) {
  const small = mobile || tablet || (typeof memoryGB === "number" && memoryGB <= 4);
  return small ? Math.min(chosenMB, SMALL_DEVICE_MAX_MB) : chosenMB;
}

// Whether to warn about the chosen size: it is above what is safe on a small
// device, and the browser (Safari, Firefox) doesn't say if this is one.
export function mayExhaustMemory(chosenMB, device = {}) {
  return typeof device.memoryGB !== "number" && maxDocumentMB(chosenMB, device) > SMALL_DEVICE_MAX_MB;
}

let pdfjs = null;
async function loadPdfjs() {
  pdfjs ??= import(`${PDFJS}pdf.min.mjs`).then(lib => {
    lib.GlobalWorkerOptions.workerSrc = new URL(`${PDFJS}pdf.worker.min.mjs`, import.meta.url).href;
    return lib;
  }).catch(err => {
    pdfjs = null; // try again next time
    throw err;
  });
  return pdfjs;
}

export const isPdf = file => file.type === "application/pdf" || /\.pdf$/i.test(file.name);

// The document's text, trimmed. Throws DocumentTooLongError past maxChars.
export async function readDocumentText(file, maxChars = MAX_ATTACHMENT_CHARS) {
  if (isPdf(file)) {
    // "%PDF-" is near the start of every PDF: look before loading the rest
    const start = new TextDecoder("latin1").decode(await file.slice(0, 1024).arrayBuffer());
    if (!start.includes("%PDF-")) throw new NotPdfError();
    const lib = await loadPdfjs();
    return (await pdfText(lib, await file.arrayBuffer(), maxChars)).trim();
  }
  // A character takes at most 3 bytes per unit of string length in UTF-8,
  // so a larger file is too long whatever is in it: no need to read it
  if (file.size > maxChars * 3 + 3) throw new DocumentTooLongError();
  const text = (await file.text()).trim();
  if (text.length > maxChars) throw new DocumentTooLongError();
  return text;
}

async function pdfText(lib, data, maxChars) {
  // isEvalSupported: no code made from what's in the file
  const task = lib.getDocument({ data, isEvalSupported: false });
  try {
    const pdf = await task.promise;
    const pages = [];
    let length = 0;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      // The page's text arrives in parts, so even one huge page stops early
      const reader = page.streamTextContent().getReader();
      const words = [];
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const item of value.items) {
          words.push(item.str);
          length += item.str.length + 1;
        }
        if (length > maxChars) {
          reader.cancel(new Error("Enough text")).catch(() => {});
          throw new DocumentTooLongError();
        }
      }
      pages.push(words.join(" "));
      page.cleanup();
    }
    return pages.join("\n");
  } finally {
    task.destroy().catch(() => {}); // frees the file and PDF.js's worker
  }
}
