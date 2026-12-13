// Writes the pages search engines and link previews read, one per language,
// from index.html and locales/*.js:
//
//   index.html        English, and the app's main page: there the saved
//                     choice or the browser picks the language (x-default)
//   <code>/index.html  the same page in that language (id/, ja/): its
//                     address fixes the language
//   sitemap.xml       every page, with the other languages of each:
//                     these, and the user manual and READMEs
//   _data/docs.json   the tags of each user-manual and README page, in its
//                     language, for GitHub Pages (tools/docs-meta.js)
//
// Each page gets, in its own language, the title, description, link-preview
// tags and card, its own address (canonical), and links to the others
// (hreflang).
// Only the block between <!-- page:start --> and <!-- page:end --> differs
// in index.html; <code>/index.html is a copy with <base href="../">, so the
// app's files load from the main folder as they do on the main page.
//
// Usage: npm run pages            (rewrites the files)
//        npm run pages -- --check (fails if they're out of date)
// tests/unit/pages.spec.js checks the files on disk match.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, pagePath, textDirection } from "../i18n.js";
import { SITE_URL } from "../version.js";
import { docsMeta } from "./docs-meta.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const START = "<!-- page:start -->";
const END = "<!-- page:end -->";

const escape = s => String(s)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const pageUrl = locale => SITE_URL + pagePath(locale);

// Each language's link-preview card, drawn by icons/build-social.cjs:
// docs/social-preview.png for English (also the repository's card on
// GitHub), docs/social-preview-<code>.png for the others
export const socialImage = locale =>
  `docs/social-preview${locale === DEFAULT_LOCALE ? "" : `-${locale}`}.png`;

// The words on a language's card (\n marks a line break), and the same as
// plain text: build-social.cjs writes that into the PNG as its Description,
// so tests/unit/social-preview.spec.js can tell when a card is out of date
export async function cardWords(locale) {
  const catalog = (await import(`../locales/${locale}.js`)).default;
  const words = {
    promise: catalog.app["card-promise"],
    proof: catalog.app["card-proof"],
    // The language's own address, as people would type it
    address: pageUrl(locale).replace(/^https:\/\//, "").replace(/\/$/, ""),
    poweredBy: catalog.about["powered-by"],
  };
  const credit = `${words.address} · ${words.poweredBy.replace("{webllm}", "WebLLM")}`;
  return { ...words, description: `Hearth\n${words.promise}\n${words.proof}\n${credit}` };
}

// Open Graph writes a locale as language_TERRITORY: ja → ja_JP
export function ogLocale(code) {
  const l = new Intl.Locale(code).maximize();
  return `${l.language}_${l.region}`;
}

async function catalogs() {
  const out = {};
  for (const code of SUPPORTED_LOCALES) out[code] = (await import(`../locales/${code}.js`)).default;
  return out;
}

function headBlock(locale, messages) {
  const m = messages[locale].app;
  const others = SUPPORTED_LOCALES.filter(c => c !== locale);
  const lines = [
    `<title>${escape(m.title)}</title>`,
    `<meta name="description" content="${escape(m.description)}" />`,
    `<link rel="canonical" href="${pageUrl(locale)}" />`,
    ...SUPPORTED_LOCALES.map(c => `<link rel="alternate" hreflang="${c}" href="${pageUrl(c)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${pageUrl(DEFAULT_LOCALE)}" />`,
    `<meta property="og:title" content="${escape(m.title)}" />`,
    `<meta property="og:description" content="${escape(m["share-description"])}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${pageUrl(locale)}" />`,
    `<meta property="og:locale" content="${ogLocale(locale)}" />`,
    ...others.map(c => `<meta property="og:locale:alternate" content="${ogLocale(c)}" />`),
    `<meta property="og:image" content="${SITE_URL}${socialImage(locale)}" />`,
    `<meta property="og:image:width" content="1280" />`,
    `<meta property="og:image:height" content="640" />`,
    `<meta property="og:image:alt" content="${escape(m["share-image-alt"])}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  return [START, ...lines, END].join("\n  ");
}

function withBlock(html, block) {
  const from = html.indexOf(START);
  const to = html.indexOf(END);
  if (from < 0 || to < from) throw new Error(`index.html needs ${START} … ${END} in <head>`);
  return html.slice(0, from) + block + html.slice(to + END.length);
}

function languagePage(main, locale, messages) {
  let html = withBlock(main, headBlock(locale, messages));
  const htmlTag = /<html lang="[^"]*">/;
  if (!htmlTag.test(html)) throw new Error('index.html must start with <html lang="…">');
  const dir = textDirection(locale) === "rtl" ? ' dir="rtl"' : "";
  html = html.replace(htmlTag, `<html lang="${locale}"${dir} data-page-language="${locale}">`);
  // The app's files are in the folder above; <base> must come before any
  // relative address, so straight after <meta charset>
  html = html.replace(/(<meta charset="[^"]*" \/>\n)/, `$1  <base href="../" />\n`);
  if (!html.includes('<base href="../" />')) throw new Error("index.html needs <meta charset> in <head>");
  return html.replace("<!DOCTYPE html>\n",
    `<!DOCTYPE html>\n<!-- Written by tools/build-pages.js from index.html and locales/${locale}.js: do not edit, run \`npm run pages\`. -->\n`);
}

// Every page with its other languages: [{ url, alternates: [{ lang, url }] }]
function sitemap(entries) {
  const urls = entries.map(({ url, alternates }) => {
    const english = alternates.find(a => a.lang === DEFAULT_LOCALE);
    const links = alternates.length < 2 ? [] : alternates
      .map(a => `    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${a.url}" />`)
      .concat(english ? [`    <xhtml:link rel="alternate" hreflang="x-default" href="${english.url}" />`] : []);
    return [`  <url>`, `    <loc>${url}</loc>`, ...links, `  </url>`].join("\n");
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by tools/build-pages.js: do not edit, run \`npm run pages\`. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

// The files as they should be: { "index.html": "...", "ja/index.html": ... }
export async function buildPages(mainHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8")) {
  const messages = await catalogs();
  const files = { "index.html": withBlock(mainHtml, headBlock(DEFAULT_LOCALE, messages)) };
  for (const code of SUPPORTED_LOCALES) {
    if (code !== DEFAULT_LOCALE) files[`${code}/index.html`] = languagePage(files["index.html"], code, messages);
  }
  const appPages = SUPPORTED_LOCALES.map(c => ({ lang: c, url: pageUrl(c) }));
  const docs = await docsMeta(ROOT);
  files["sitemap.xml"] = sitemap([
    ...appPages.map(p => ({ url: p.url, alternates: appPages })),
    ...Object.values(docs),
  ]);
  files["_data/docs.json"] = JSON.stringify(docs, null, 2) + "\n";
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  for (const [rel, content] of Object.entries(await buildPages())) {
    const file = path.join(ROOT, rel);
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (current === content) continue;
    stale.push(rel);
    if (!check) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
  }
  if (check && stale.length) {
    console.error(`Out of date: ${stale.join(", ")}. Run \`npm run pages\`.`);
    process.exit(1);
  }
  console.log(stale.length ? `${check ? "Out of date" : "Wrote"}: ${stale.join(", ")}` : "Pages are up to date");
}
