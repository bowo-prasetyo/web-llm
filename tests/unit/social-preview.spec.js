// The social preview card (docs/social-preview.png) and the link-preview
// tags in index.html that point to it.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SITE = "https://bowo-prasetyo.github.io/web-llm/";
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const meta = (attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? m[1] : null;
};

test("the card meets GitHub's requirements", () => {
  const file = path.join(ROOT, "docs", "social-preview.png");
  const png = fs.readFileSync(file);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  // IHDR: width and height, big-endian, at bytes 16 and 20
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1280, 640]);
  expect(png.length).toBeLessThan(1024 * 1024); // GitHub's limit is 1 MB
});

test("links to the app show the card", () => {
  const image = meta("property", "og:image");
  expect(image).toBe(SITE + "docs/social-preview.png");
  // The URL is the file in this repository, as published by GitHub Pages
  expect(fs.existsSync(path.join(ROOT, image.slice(SITE.length)))).toBe(true);
  expect(meta("property", "og:image:width")).toBe("1280");
  expect(meta("property", "og:image:height")).toBe("640");
  expect(meta("property", "og:image:alt")).toMatch(/Hearth/);
  expect(meta("property", "og:url")).toBe(SITE);
  expect(meta("name", "twitter:card")).toBe("summary_large_image");
});
