// The published docs (user manual and translated READMEs, rendered by GitHub
// Pages): each says what language it's in, with a title and description in
// that language, and points to the same page in the other languages
// (tools/docs-meta.js → _data/docs.json → _layouts/default.html).
//
// The build itself can't run here (it needs Ruby and the github-pages gem);
// what these check is the data the layout prints and the layout's use of it.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "../../i18n.js";
import { SITE_URL } from "../../version.js";
import { plainText, shorten, chapterSummaries, publishedPath } from "../../tools/docs-meta.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const docs = JSON.parse(read("_data/docs.json"));
const MANUAL = "docs/user-manual";
const manualPages = fs.readdirSync(path.join(ROOT, MANUAL)).filter(f => f.endsWith(".md")).sort();

test("every manual page, in every language, and the translated READMEs have tags", () => {
  for (const code of SUPPORTED_LOCALES) {
    const dir = code === DEFAULT_LOCALE ? MANUAL : `${MANUAL}/${code}`;
    for (const f of manualPages) expect(docs[`${dir}/${f}`], `${dir}/${f}`).toBeTruthy();
    if (code !== DEFAULT_LOCALE) expect(docs[`README.${code}.md`], `README.${code}.md`).toBeTruthy();
  }
  // The English README isn't a page: the app's index.html has the address
  expect(docs["README.md"]).toBeUndefined();
});

test("each page is in its folder's language, at the address Pages gives it", () => {
  for (const [file, d] of Object.entries(docs)) {
    const lang = /^README\.([\w-]+)\.md$/.exec(file)?.[1] ?? new RegExp(`^${MANUAL}/([\\w-]+)/`).exec(file)?.[1] ?? DEFAULT_LOCALE;
    expect(d.lang, file).toBe(lang);
    const want = path.basename(file) === "README.md" ? path.dirname(file) + "/" : file.replace(/\.md$/, ".html");
    expect(d.url, file).toBe(SITE_URL + want);
    expect(d.head).toContain(`<link rel="canonical" href="${d.url}" />`);
  }
});

test("language links are complete and point both ways", () => {
  const byUrl = Object.fromEntries(Object.values(docs).map(d => [d.url, d]));
  for (const [file, d] of Object.entries(docs)) {
    const langs = d.alternates.map(a => a.lang);
    expect(langs, file).toContain(d.lang);
    expect(new Set(langs).size, file).toBe(langs.length);
    for (const a of d.alternates) {
      // Each one is a page with tags of its own, listing the same set back
      expect(byUrl[a.url], `${file} → ${a.url}`).toBeTruthy();
      expect(byUrl[a.url].alternates, `${a.url} ↔ ${file}`).toEqual(d.alternates);
      expect(d.head).toContain(`<link rel="alternate" hreflang="${a.lang}" href="${a.url}" />`);
    }
    const english = d.alternates.find(a => a.lang === DEFAULT_LOCALE);
    if (english) expect(d.head).toContain(`<link rel="alternate" hreflang="x-default" href="${english.url}" />`);
    if (file.startsWith(MANUAL)) expect(langs.sort(), file).toEqual([...SUPPORTED_LOCALES].sort());
  }
});

test("titles and descriptions are the page's own, in its language", async () => {
  const titles = new Set();
  for (const [file, d] of Object.entries(docs)) {
    expect(d.title, file).toBeTruthy();
    expect(titles.has(d.title), `${file}: title "${d.title}" is used twice`).toBe(false);
    titles.add(d.title);
    expect(d.description.length, file).toBeGreaterThan(20 / (d.lang === "ja" ? 2 : 1));
    // Not the language switcher or chapter navigation
    expect(d.description, file).not.toMatch(/ · |[←→]/);
    expect([...d.description].length, file).toBeLessThanOrEqual(d.lang === "ja" ? 100 : 160);
    expect(d.head, file).toContain(`<meta name="description" content="${d.description.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" />`);
  }
  // A chapter's description is its summary on that language's contents page
  for (const code of SUPPORTED_LOCALES) {
    const dir = code === DEFAULT_LOCALE ? MANUAL : `${MANUAL}/${code}`;
    const summaries = chapterSummaries(read(`${dir}/README.md`));
    expect(Object.keys(summaries).sort(), code).toEqual(manualPages.filter(f => f !== "README.md"));
    const settings = summaries["07-settings.md"];
    expect(docs[`${dir}/07-settings.md`].description.toLowerCase()).toBe(settings.toLowerCase());
  }
  // A README's is the app's description in that language
  for (const code of SUPPORTED_LOCALES.filter(c => c !== DEFAULT_LOCALE)) {
    const { app } = (await import(`../../locales/${code}.js`)).default;
    expect(docs[`README.${code}.md`].description).toBe(app.description);
  }
});

test("link previews show the page's language and card", () => {
  for (const [file, d] of Object.entries(docs)) {
    const card = d.lang === DEFAULT_LOCALE ? "social-preview.png" : `social-preview-${d.lang}.png`;
    expect(d.head, file).toContain(`<meta property="og:image" content="${SITE_URL}docs/${card}" />`);
    expect(fs.existsSync(path.join(ROOT, "docs", card)), card).toBe(true);
    expect(d.head).toContain(`<meta property="og:locale" content="${new Intl.Locale(d.lang).maximize().language}_`);
    expect(d.head).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(d.head.match(/<title>/g)).toHaveLength(1);
  }
});

test("the layout prints the page's tags, and Primer's for other pages", () => {
  const layout = read("_layouts/default.html");
  expect(layout).toContain("{%- assign doc = site.data.docs[page.path] -%}");
  expect(layout).toMatch(/<html lang="\{% if doc %\}\{\{ doc\.lang \}\}\{% else %\}\{\{ site\.lang \| default: "en-US" \}\}\{% endif %\}">/);
  expect(layout).toContain("{% if doc %}{{ doc.head }}{% else %}{% seo %}{% endif %}");
  // Still Primer's page: its stylesheet and the custom-head hook
  expect(layout).toContain('{{ "/assets/css/style.css?v=" | append: site.github.build_revision | relative_url }}');
  expect(layout).toContain("{% include head-custom.html %}");
});

test("the sitemap lists every doc page with its other languages", () => {
  const xml = read("sitemap.xml");
  for (const d of Object.values(docs)) {
    const block = xml.split("<url>").find(b => b.includes(`<loc>${d.url}</loc>`));
    expect(block, d.url).toBeTruthy();
    if (d.alternates.length > 1) {
      for (const a of d.alternates) expect(block).toContain(`hreflang="${a.lang}" href="${a.url}"`);
    }
  }
});

test("helpers: plain text, shortening, summaries and published addresses", () => {
  expect(plainText("**Hello** [world](x.md) `code` ![img](a.png)")).toBe("Hello world code");
  expect(shorten("word ".repeat(50).trim(), "en")).toMatch(/^(word ){30,}word…$/);
  expect([...shorten("あ".repeat(150), "ja")]).toHaveLength(100);
  expect(shorten("Short.", "en")).toBe("Short.");
  expect(chapterSummaries("1. [Start](01-a.md): what you need.\n| [3. Chats](03-b.md) | Find old chats |\n| [Web](https://x) | no |"))
    .toEqual({ "01-a.md": "what you need.", "03-b.md": "Find old chats" });
  const exists = f => f === "index.html";
  expect(publishedPath("README.md", exists, ".")).toBeNull();
  expect(publishedPath("docs/user-manual/README.md", exists, ".")).toBe("docs/user-manual/");
  expect(publishedPath("README.ja.md", exists, ".")).toBe("README.ja.html");
  expect(publishedPath("docs/user-manual/ja/07-settings.md", exists, ".")).toBe("docs/user-manual/ja/07-settings.html");
});

// GitHub Pages runs every Markdown file through Liquid before Markdown, so
// `{{ x }}` or `{% x %}` in a page — say, a Vue template in a code sample — is
// taken as a Liquid command and vanishes from the site (it still looks right
// on GitHub). Wrap such a sample in raw tags hidden in HTML comments, which
// GitHub doesn't show:
//   <!-- {% raw %} -->
//   ```html … ```
//   <!-- {% endraw %} -->
function publishedMarkdown(dir = ROOT) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    // Jekyll skips dot- and underscore-folders and node_modules
    if (/^[._]/.test(e.name) || e.name === "node_modules") return [];
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return publishedMarkdown(full);
    return e.name.endsWith(".md") ? [path.relative(ROOT, full)] : [];
  });
}

test("no page has Liquid braces outside raw tags", () => {
  const files = publishedMarkdown();
  expect(files).toContain("docs/translating.md");
  for (const file of files) {
    const outside = read(file).replace(/<!-- \{% raw %\} -->[\s\S]*?<!-- \{% endraw %\} -->/g, "");
    const lines = outside.split("\n").filter(l => /\{\{|\{%/.test(l));
    expect(lines, `${file}: wrap in <!-- {% raw %} --> … <!-- {% endraw %} -->`).toEqual([]);
  }
});
