// The pages search engines read, one per language (tools/build-pages.js):
// each says its own language in the HTML itself, without running the app,
// and points to the others.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPages, ogLocale, pageUrl } from "../../tools/build-pages.js";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, pagePath, pageLanguage } from "../../i18n.js";
import { SITE_URL } from "../../version.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const pageFile = code => pagePath(code) + "index.html";

const attr = (html, re) => html.match(re)?.[1] ?? null;
const meta = (html, kind, name) => attr(html, new RegExp(`<meta ${kind}="${name}" content="([^"]*)"`));
const hreflangs = html => Object.fromEntries(
  [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>/g)].map(m => [m[1], m[2]]));
const unescape = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

test("the pages and sitemap on disk are up to date (npm run pages)", async () => {
  const built = await buildPages();
  for (const [rel, content] of Object.entries(built)) {
    expect(fs.existsSync(path.join(ROOT, rel)), `${rel} is missing: run npm run pages`).toBe(true);
    expect(read(rel), `${rel} is out of date: run npm run pages`).toBe(content);
  }
});

test("building is repeatable: a built index.html builds to itself", async () => {
  const once = await buildPages();
  const twice = await buildPages(once["index.html"]);
  expect(twice).toEqual(once);
});

test("each language has its own address", () => {
  expect(pagePath(DEFAULT_LOCALE)).toBe("");
  expect(pagePath("ja")).toBe("ja/");
  expect(pageUrl("id")).toBe(SITE_URL + "id/");
  expect(pageUrl(DEFAULT_LOCALE)).toBe(SITE_URL);
});

for (const code of SUPPORTED_LOCALES) {
  test(`the ${code} page is in ${code} without running any script`, async () => {
    const html = read(pageFile(code));
    const app = (await import(`../../locales/${code}.js`)).default.app;

    expect(attr(html, /<html lang="([^"]+)"/)).toBe(code);
    expect(attr(html, /<title>([^<]*)<\/title>/)).toBe(app.title);
    expect(unescape(meta(html, "name", "description"))).toBe(app.description);
    expect(unescape(meta(html, "property", "og:title"))).toBe(app.title);
    expect(unescape(meta(html, "property", "og:description"))).toBe(app["share-description"]);
    expect(unescape(meta(html, "property", "og:image:alt"))).toBe(app["share-image-alt"]);
    expect(meta(html, "property", "og:locale")).toBe(ogLocale(code));
    // Its own address, the same in canonical, og:url and the sitemap
    expect(attr(html, /<link rel="canonical" href="([^"]+)"/)).toBe(pageUrl(code));
    expect(meta(html, "property", "og:url")).toBe(pageUrl(code));
    // Every language, itself included, and the main page for everyone else
    expect(hreflangs(html)).toEqual({
      ...Object.fromEntries(SUPPORTED_LOCALES.map(c => [c, pageUrl(c)])),
      "x-default": pageUrl(DEFAULT_LOCALE),
    });
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/<meta name="description"/g)).toHaveLength(1);

    if (code === DEFAULT_LOCALE) {
      // The main page: the saved choice or the browser decides
      expect(html).not.toContain("data-page-language");
      expect(html).not.toContain("<base ");
    } else {
      // Fixed by the address, with the app's files one folder up, and
      // <base> before anything that loads a file
      expect(attr(html, /data-page-language="([^"]+)"/)).toBe(code);
      const base = html.indexOf('<base href="../" />');
      expect(base).toBeGreaterThan(0);
      expect(base).toBeLessThan(html.search(/ (href|src)="\.\//));
      // Otherwise the same page: same scripts and styles
      const files = h => [...h.matchAll(/ (?:href|src)="(\.\/[^"]+)"/g)].map(m => m[1]);
      expect(files(html)).toEqual(files(read("index.html")));
    }
  });
}

test("Open Graph locales are language_TERRITORY", () => {
  expect(ogLocale("en")).toBe("en_US");
  expect(ogLocale("id")).toBe("id_ID");
  expect(ogLocale("ja")).toBe("ja_JP");
  expect(ogLocale("pt-BR")).toBe("pt_BR");
});

test("the sitemap lists the app's pages first, each with its other languages", () => {
  const xml = read("sitemap.xml");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  expect(locs.slice(0, SUPPORTED_LOCALES.length)).toEqual(SUPPORTED_LOCALES.map(pageUrl));
  for (const block of xml.split("<url>").slice(1, SUPPORTED_LOCALES.length + 1)) {
    for (const c of SUPPORTED_LOCALES) expect(block).toContain(`hreflang="${c}" href="${pageUrl(c)}"`);
    expect(block).toContain(`hreflang="x-default" href="${pageUrl(DEFAULT_LOCALE)}"`);
  }
  // Then the docs (tests/unit/docs-pages.spec.js)
});

test("every language's page works offline and is checked for updates", () => {
  const sw = read("sw.js");
  const appFiles = read("app.js").match(/const APP_FILES = \[([\s\S]*?)\];/)[1];
  for (const code of SUPPORTED_LOCALES) {
    const file = `"./${pageFile(code)}"`;
    expect(sw, `${file} in sw.js SHELL_FILES`).toContain(file);
    expect(appFiles, `${file} in app.js APP_FILES`).toContain(file);
  }
});

test("a page's language comes from <html data-page-language>", () => {
  const doc = code => ({ documentElement: { dataset: code ? { pageLanguage: code } : {} } });
  expect(pageLanguage(doc("ja"))).toBe("ja");
  expect(pageLanguage(doc(null))).toBeNull();
  // A language the app doesn't ship: the main page's rules
  expect(pageLanguage(doc("xx"))).toBeNull();
  expect(pageLanguage(undefined)).toBeNull();
});
