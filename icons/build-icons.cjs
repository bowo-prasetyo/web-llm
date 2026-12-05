// Draws the Hearth icons: a flame inside an arched hearth, amber on the
// app's dark background. Run `npm run icons` after changing the geometry
// (in mark.cjs); it rewrites hearth.svg and the PNGs in this folder, and
// the social preview image (build-social.cjs). The same mark is drawn
// inline in the app header (app.js, .header-mark).
const path = require("path");
const fs = require("fs");
const { chromium } = require("@playwright/test");

const { BG, mark } = require("./mark.cjs");

// maskable: full-bleed background with the mark inside the 80% safe circle
// (Android masks; iOS rounds the corners of apple-touch-icon itself).
function icon({ maskable = false, inner = true, stroke = 34, radius = 112, scale = 1 } = {}) {
  const s = maskable ? 0.78 : scale, t = 256 * (1 - s);
  const bg = maskable ? `<rect width="512" height="512" fill="${BG}"/>`
                      : `<rect width="512" height="512" rx="${radius}" fill="${BG}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<g transform="translate(${t} ${t}) scale(${s})">${mark({ inner, stroke })}</g></svg>`;
}

(async () => {
  const dir = __dirname;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const jobs = [
    ["icon-512.png", 512, icon()],
    ["icon-192.png", 192, icon()],
    ["apple-touch-icon.png", 180, icon({ maskable: true })],
    ["icon-maskable-512.png", 512, icon({ maskable: true })],
    ["favicon-32.png", 32, icon({ inner: false, stroke: 46, radius: 96, scale: 1.22 })],
  ];
  for (const [name, size, svg] of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body>`);
    await page.locator("svg").screenshot({ path: path.join(dir, name), omitBackground: true });
  }
  fs.writeFileSync(path.join(dir, "hearth.svg"), icon() + "\n");
  await browser.close();
})();
