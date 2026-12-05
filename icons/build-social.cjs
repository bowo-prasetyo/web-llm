// Draws the social preview image: the card shown when the repository or the
// app is shared on GitHub, chat apps and social sites. 1280×640 (GitHub's
// recommended size, 2:1), written to docs/social-preview.png. Run with
// `npm run icons`, which also redraws the icons from the same mark.
//
// GitHub has no API for the repository's social preview: upload the PNG in
// the repository's Settings → General → Social preview. The app's own page
// links it as its og:image (index.html).
//
// Layout: the mark on the left in a soft amber glow (firelight from the
// hearth), the name, the promise, the proof line and the credit on the
// right; words as in docs/brand.md. Everything sits well inside the edges,
// so sites that crop to about 1.91:1 (LinkedIn, Facebook) cut nothing.
const path = require("path");
const fs = require("fs");
const { chromium } = require("@playwright/test");
const { BG, mark } = require("./mark.cjs");

const W = 1280, H = 640;
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "docs", "social-preview.png");

// The app's own font files, embedded so the card renders the same anywhere
function font(file) {
  return "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "fonts", file)).toString("base64");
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

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: "DM Sans"; font-weight: 100 1000; src: url(${font("dm-sans-latin.woff2")}) format("woff2"); }
@font-face { font-family: "DM Mono"; font-weight: 500; src: url(${font("dm-mono-500-latin.woff2")}) format("woff2"); }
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
  font-family: "DM Sans", system-ui, sans-serif;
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
.credit {
  position: absolute;
  left: 580px; right: 88px; bottom: 56px;
  display: flex; align-items: baseline; gap: 16px;
  font-family: "DM Mono", monospace;
  font-weight: 500;
  font-size: 18px;
  letter-spacing: .02em;
  color: ${C.text3};
}
.credit b { font-weight: 500; color: ${C.text2}; }
.credit i { font-style: normal; color: ${C.amber}; }
</style></head><body><div class="card">
  <svg class="mark" viewBox="0 0 512 512" aria-hidden="true">${mark()}</svg>
  <div class="words">
    <div class="name">Hearth</div>
    <div class="rule"></div>
    <div class="promise">Private AI chat that<br>lives in your browser.</div>
    <div class="proof">No server. No account. Works offline.</div>
  </div>
  <div class="credit"><span>bowo-prasetyo.github.io/web-llm</span><i>·</i><span>Powered by <b>WebLLM</b></span></div>
</div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  // Fail loudly rather than ship a card in a fallback font
  const loaded = await page.evaluate(() => ["500 84px 'DM Mono'", "500 46px 'DM Sans'"].every(f => document.fonts.check(f)));
  if (!loaded) throw new Error("The brand fonts didn't load");
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();
  console.log(`Wrote ${path.relative(ROOT, OUT)} (${W}×${H}, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`);
})();
