// Draws the social preview images: the card shown when the repository or
// the app is shared on GitHub, chat apps and social sites. One card per
// language, in its own words, 1280×640 (GitHub's recommended size, 2:1):
// docs/social-preview.png for English, docs/social-preview-<code>.png for
// the others (tools/build-pages.js names them, and links each from its
// language's page as og:image). Run with `npm run icons`, which also redraws
// the icons from the same mark.
//
// GitHub has no API for the repository's social preview: upload the English
// PNG in the repository's Settings → General → Social preview.
//
// Layout: the mark on the left in a soft amber glow (firelight from the
// hearth), the name, the promise, the proof line and the credit on the
// right; words as in docs/brand.md, from locales/<code>.js (app.card-promise,
// app.card-proof, about.powered-by), where \n marks a line break. Everything
// sits well inside the edges, so sites that crop to about 1.91:1 (LinkedIn,
// Facebook) cut nothing. The script fails rather than ship a card whose
// words don't fit, wrap unexpectedly, or fall back to another font.
//
// Fonts are embedded, so the cards come out the same anywhere: the app's own
// DM Sans and DM Mono, and for Japanese (which DM Sans doesn't cover) Noto
// Sans JP from @fontsource-variable/noto-sans-jp, only the parts that hold
// the card's characters.
const path = require("path");
const fs = require("fs");
const { chromium } = require("@playwright/test");
const { BG, mark } = require("./mark.cjs");

const W = 1280, H = 640;
const ROOT = path.join(__dirname, "..");

function dataUrl(file, type = "font/woff2") {
  return `data:${type};base64,` + fs.readFileSync(file).toString("base64");
}
const appFont = file => dataUrl(path.join(ROOT, "fonts", file));

// Characters written without DM Sans: CJK punctuation, kana, kanji and
// full-width forms
const CJK = /[　-ヿ㐀-鿿豈-﫿＀-￯]/u;

// @font-face rules for the parts of Noto Sans JP that hold the CJK
// characters in `text`, from the package's own unicode-range split
function cjkFontFaces(text) {
  const chars = [...new Set([...text].filter(ch => CJK.test(ch)))];
  if (!chars.length) return "";
  const dir = path.dirname(require.resolve("@fontsource-variable/noto-sans-jp/index.css"));
  const css = fs.readFileSync(path.join(dir, "index.css"), "utf8");
  const faces = [];
  const covered = new Set();
  for (const block of css.split("@font-face").slice(1)) {
    const file = /url\(\.\/(files\/[^)]+\.woff2)\)/.exec(block)?.[1];
    const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1];
    if (!file || !range) continue;
    const spans = range.split(",").map(r => {
      const [a, b] = r.trim().replace(/^U\+/i, "").split("-");
      return [parseInt(a, 16), parseInt(b ?? a, 16)];
    });
    const inRange = ch => spans.some(([a, b]) => ch.codePointAt(0) >= a && ch.codePointAt(0) <= b);
    const needed = chars.filter(inRange);
    if (!needed.length) continue;
    needed.forEach(ch => covered.add(ch));
    faces.push(`@font-face { font-family: "Noto Sans JP"; font-weight: 100 900; ` +
      `src: url(${dataUrl(path.join(dir, file))}) format("woff2"); unicode-range: ${range}; }`);
  }
  const missing = chars.filter(ch => !covered.has(ch));
  if (missing.length) throw new Error(`Noto Sans JP has no glyph for: ${missing.join(" ")}`);
  return faces.join("\n");
}

// Colours: the dark theme's tokens (style.css)
const C = {
  bg: BG,               // --bg
  amber: "#ffab1a",     // --amber: the mark
  amberText: "#ffcc66", // --amber-text: the name
  text: "#e8e4dc",      // --text
  text2: "#b3ada2",     // between --text and --text-2, for the proof line at this size
  text3: "#968f84",     // --text-3
};

// PNG text: an iTXt chunk (UTF-8, so any language) before IEND
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function withText(png, keyword, text) {
  const data = Buffer.concat([Buffer.from(keyword, "latin1"), Buffer.from([0, 0, 0, 0, 0]), Buffer.from(text, "utf8")]);
  const type = Buffer.from("iTXt", "latin1");
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([type, data])));
  const iend = png.length - 12; // the last chunk: length, "IEND", CRC
  if (png.toString("latin1", iend + 4, iend + 8) !== "IEND") throw new Error("Not a PNG ending in IEND");
  return Buffer.concat([png.subarray(0, iend), len, type, data, crc, png.subarray(iend)]);
}

const escape = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function cardHtml({ locale, promise, proof, address, poweredBy }) {
  const credit = escape(poweredBy).replace("{webllm}", "<b>WebLLM</b>");
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><style>
@font-face { font-family: "DM Sans"; font-weight: 100 1000; src: url(${appFont("dm-sans-latin.woff2")}) format("woff2"); }
@font-face { font-family: "DM Mono"; font-weight: 500; src: url(${appFont("dm-mono-500-latin.woff2")}) format("woff2"); }
${cjkFontFaces(promise + proof + poweredBy)}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; background: ${C.bg}; }
.card {
  position: relative;
  width: ${W}px; height: ${H}px;
  overflow: hidden;
  background:
    /* firelight: a warm glow centred on the flame, fading out to the right */
    radial-gradient(520px 420px at 318px 352px, rgba(255,171,26,.20), rgba(255,171,26,.07) 45%, rgba(255,171,26,0) 72%),
    /* a faint warmth along the floor */
    radial-gradient(700px 160px at 318px 640px, rgba(255,140,20,.06), rgba(255,140,20,0) 70%),
    ${C.bg};
  font-family: "DM Sans", "Noto Sans JP", sans-serif;
  -webkit-font-smoothing: antialiased;
}
.mark {
  position: absolute;
  left: 108px; top: 112px;
  width: 420px; height: 420px;
}
.words {
  position: absolute;
  left: 580px; top: 0; bottom: 0; right: 88px;
  display: flex; flex-direction: column; justify-content: center;
}
.name {
  font-family: "DM Mono", monospace;
  font-weight: 500;
  font-size: 84px;
  line-height: 1;
  letter-spacing: .16em;
  text-transform: uppercase;
  color: ${C.amberText};
  margin-left: -4px; /* optical: line the H up with the text below */
}
.rule {
  width: 72px; height: 4px; border-radius: 2px;
  background: ${C.amber};
  margin: 34px 0 30px;
}
.promise, .proof { white-space: pre-line; }
.promise {
  font-size: 46px;
  font-weight: 500;
  line-height: 1.16;
  letter-spacing: -.01em;
  color: ${C.text};
}
.proof {
  margin-top: 26px;
  font-size: 30px;
  font-weight: 400;
  line-height: 1.3;
  color: ${C.text2};
}
/* Japanese: a little smaller and more open, as kanji are dense; no
   negative tracking, and lines break only where the catalog says */
:lang(ja) .promise { font-size: 44px; line-height: 1.36; letter-spacing: .01em; }
:lang(ja) .proof { font-size: 28px; line-height: 1.5; margin-top: 22px; }
:lang(ja) .promise, :lang(ja) .proof { line-break: strict; word-break: keep-all; }
.credit {
  position: absolute;
  /* reaches nearer the right edge than the words: the address is longer
     on the language pages; still clear of a 1.91:1 crop (29px a side) */
  left: 580px; right: 56px; bottom: 56px;
  display: flex; align-items: baseline; gap: 16px;
  white-space: nowrap;
  font-family: "DM Mono", "Noto Sans JP", monospace;
  font-weight: 500;
  font-size: 18px;
  letter-spacing: .02em;
  color: ${C.text3};
}
/* a long address (a language's page) closes up the tracking to fit */
.credit.tight { letter-spacing: 0; }
.credit b { font-weight: 500; color: ${C.text2}; }
.credit i { font-style: normal; color: ${C.amber}; }
</style></head><body><div class="card">
  <svg class="mark" viewBox="0 0 512 512" aria-hidden="true">${mark()}</svg>
  <div class="words">
    <div class="name">Hearth</div>
    <div class="rule"></div>
    <div class="promise">${escape(promise)}</div>
    <div class="proof">${escape(proof)}</div>
  </div>
  <div class="credit"><span>${escape(address)}</span><i>·</i><span>${credit}</span></div>
</div></body></html>`;
}

// Problems with a drawn card: fonts that didn't load, lines that wrapped
// where the catalog didn't break them, words running into the credit or
// past the edges
async function layoutProblems(page, { promise, proof }) {
  return page.evaluate(({ promise, proof }) => {
    const problems = [];
    const box = sel => document.querySelector(sel).getBoundingClientRect();
    const lines = sel => {
      const el = document.querySelector(sel);
      return Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    };
    const fonts = ["500 84px 'DM Mono'", "500 46px 'DM Sans'"];
    if (!fonts.every(f => document.fonts.check(f))) problems.push("the brand fonts didn't load");
    if (!document.fonts.check("500 46px 'DM Sans', 'Noto Sans JP'", promise + proof)) problems.push("a font for the words didn't load");
    for (const [sel, text] of [[".promise", promise], [".proof", proof]]) {
      const want = text.split("\n").length;
      if (lines(sel) !== want) problems.push(`${sel} takes ${lines(sel)} lines instead of ${want}: shorten it or move the \\n`);
    }
    const credit = document.querySelector(".credit");
    if (credit.scrollWidth > credit.clientWidth) problems.push(`the credit line is too wide (${credit.scrollWidth}px of ${credit.clientWidth}px)`);
    const words = [box(".name"), box(".proof")];
    if (words[0].top < 48) problems.push("the words start too near the top");
    if (words[1].bottom > box(".credit").top - 32) problems.push("the words run into the credit line");
    for (const sel of [".promise", ".proof"]) {
      const el = document.querySelector(sel);
      if (el.scrollWidth > el.clientWidth) problems.push(`${sel} is wider than the card's text column`);
    }
    return problems;
  }, { promise, proof });
}

(async () => {
  const { SUPPORTED_LOCALES } = await import("../i18n.js");
  const { socialImage, cardWords } = await import("../tools/build-pages.js");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  try {
    for (const locale of SUPPORTED_LOCALES) {
      const words = { locale, ...(await cardWords(locale)) };
      await page.setContent(cardHtml(words));
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        const credit = document.querySelector(".credit");
        if (credit.scrollWidth > credit.clientWidth) credit.classList.add("tight");
      });
      const problems = await layoutProblems(page, words);
      if (problems.length) throw new Error(`${locale} card: ${problems.join("; ")}`);
      const out = path.join(ROOT, socialImage(locale));
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
      fs.writeFileSync(out, withText(png, "Description", words.description));
      console.log(`Wrote ${path.relative(ROOT, out)} (${W}×${H}, ${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
    }
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err.message || err); process.exit(1); });
