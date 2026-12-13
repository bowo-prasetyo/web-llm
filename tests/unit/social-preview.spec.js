// The social preview cards (docs/social-preview*.png, one per language,
// drawn by icons/build-social.cjs) and the link-preview tags on each
// language's page that point to them.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, pagePath } from "../../i18n.js";
import { socialImage, cardWords } from "../../tools/build-pages.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SITE = "https://bowo-prasetyo.github.io/web-llm/";
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? m[1] : null;
};

// A PNG's chunks: [{ type, data }]
function chunks(png) {
  const out = [];
  for (let i = 8; i < png.length; ) {
    const length = png.readUInt32BE(i);
    out.push({ type: png.toString("latin1", i + 4, i + 8), data: png.subarray(i + 8, i + 8 + length) });
    i += 12 + length;
  }
  return out;
}

// The text of an iTXt chunk with this keyword (uncompressed, as written)
function pngText(png, keyword) {
  for (const { type, data } of chunks(png)) {
    if (type !== "iTXt") continue;
    const parts = [];
    let at = 0;
    for (let n = 0; n < 4; n++) { // keyword, flags, language tag, translated keyword
      if (n === 1) { at += 2; continue; }
      const end = data.indexOf(0, at);
      parts.push(data.toString("utf8", at, end));
      at = end + 1;
    }
    if (parts[0] === keyword) return data.toString("utf8", at);
  }
  return null;
}

test("English keeps the repository's card", () => {
  expect(socialImage(DEFAULT_LOCALE)).toBe("docs/social-preview.png");
  expect(socialImage("ja")).toBe("docs/social-preview-ja.png");
});

for (const code of SUPPORTED_LOCALES) {
  test(`the ${code} card meets GitHub's and chat apps' requirements`, () => {
    const png = fs.readFileSync(path.join(ROOT, socialImage(code)));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    // IHDR: width and height, big-endian, at bytes 16 and 20
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1280, 640]);
    expect(png.length).toBeLessThan(1024 * 1024); // GitHub's limit is 1 MB
  });

  test(`the ${code} card shows the catalog's current words (npm run icons)`, async () => {
    const png = fs.readFileSync(path.join(ROOT, socialImage(code)));
    const { description } = await cardWords(code);
    expect(pngText(png, "Description"), `${socialImage(code)} is out of date: run npm run icons`).toBe(description);
  });

  test(`links to the ${code} page show its card`, () => {
    const html = fs.readFileSync(path.join(ROOT, pagePath(code), "index.html"), "utf8");
    const image = meta(html, "property", "og:image");
    expect(image).toBe(SITE + socialImage(code));
    // The URL is the file in this repository, as published by GitHub Pages
    expect(fs.existsSync(path.join(ROOT, image.slice(SITE.length)))).toBe(true);
    expect(meta(html, "property", "og:image:width")).toBe("1280");
    expect(meta(html, "property", "og:image:height")).toBe("640");
    expect(meta(html, "property", "og:image:alt")).toMatch(/Hearth/);
    expect(meta(html, "property", "og:url")).toBe(SITE + pagePath(code));
    expect(meta(html, "name", "twitter:card")).toBe("summary_large_image");
  });
}

test("the card's words: a short promise and proof, line breaks as the catalog says", async () => {
  for (const code of SUPPORTED_LOCALES) {
    const { promise, proof, poweredBy, address } = await cardWords(code);
    // The layout has room for two lines of promise and of proof
    expect(promise.split("\n").length, `${code}: card-promise`).toBeLessThanOrEqual(2);
    expect(proof.split("\n").length, `${code}: card-proof`).toBeLessThanOrEqual(2);
    expect(poweredBy).toContain("{webllm}");
    expect(address).toBe(("bowo-prasetyo.github.io/web-llm/" + pagePath(code)).replace(/\/$/, ""));
  }
});
