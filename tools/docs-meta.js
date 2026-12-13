// What search engines and link previews read on the published docs: the
// user manual (docs/user-manual/, docs/user-manual/<code>/) and the
// translated READMEs (README.<code>.md), as GitHub Pages renders them with
// Jekyll and the Primer theme.
//
// Pages has no front matter to read here (GitHub would show it as a table at
// the top of each file), so tools/build-pages.js writes this into
// _data/docs.json, keyed by the file's path, and _layouts/default.html (the
// Primer layout with these changes) gives each page:
//   - <html lang> in its language (Primer always says en-US),
//   - a title and description in its language: the chapter's one-line
//     summary from its manual's contents page, not the repository's English
//     description,
//   - its address (canonical), the same page in the other languages
//     (hreflang, English as x-default), and its language's link-preview card.
// Other pages (developer docs, changelog) keep Primer's tags.
import fs from "node:fs";
import path from "node:path";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "../i18n.js";
import { SITE_URL } from "../version.js";

const MANUAL = "docs/user-manual";

const escape = s => String(s)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Markdown to one line of plain text: links and images to their text, no
// emphasis, code marks or HTML
export function plainText(markdown) {
  return markdown
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/(\*\*|__|\*|_|`)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const CJK = /[　-ヿ㐀-鿿＀-￯]/u;

// Search results show about 160 characters of Latin text, about 80–100 of
// Japanese. Cut at a word (or, for Japanese, a character) and add "…".
export function shorten(text, lang) {
  const max = CJK.test(text) ? 100 : 160;
  const chars = [...text];
  if (chars.length <= max) return text;
  let cut = chars.slice(0, max - 1).join("");
  if (!CJK.test(text)) cut = cut.replace(/\s+\S*$/, "");
  return cut.replace(/[\s,、，:;·—-]+$/u, "") + "…";
}

// The page's first heading
function heading(markdown) {
  return plainText(/^#\s+(.+)$/m.exec(markdown)?.[1] ?? "");
}

// The first paragraph that says something: not a heading, the navigation
// line ("← Back · Contents · Next →", "English · Bahasa Indonesia"), an
// image, a list, a table, a quote or a bold call to action
function firstParagraph(markdown) {
  for (const block of markdown.replace(/```[\s\S]*?```/g, "").split(/\n\s*\n/)) {
    const b = block.trim();
    if (!b || /^(#|!\[|<|\||>|[*-] |\d+\. )/.test(b)) continue;
    // Links, and the current page in bold, between " · "
    if (/ · /.test(b) && b.replace(/\[[^\]]*\]\([^)]*\)|\*\*[^*]+\*\*/g, "").replace(/[·\s←→]/g, "") === "") continue;
    if (/^\*\*[^*]+\*\*\s*:?\s*\[/.test(b)) continue;
    return plainText(b);
  }
  return "";
}

// A manual's contents page lists each chapter with a one-line summary,
// written for readers in that language: "1. [Title](file.md): summary." or
// "| [Title](file.md) | summary |". { "file.md": "summary" }
export function chapterSummaries(contents) {
  const out = {};
  for (const m of contents.matchAll(/^\d+\.\s+\[[^\]]+\]\(([^)#]+\.md)\):\s*(.+)$/gm)) out[m[1]] = plainText(m[2]);
  for (const m of contents.matchAll(/^\|\s*\[[^\]]+\]\(([^)#]+\.md)\)\s*\|\s*(.+?)\s*\|\s*$/gm)) out[m[1]] = plainText(m[2]);
  return out;
}

// Where GitHub Pages publishes a Markdown file: a README is its folder's
// page, unless the folder already has an index (the app's index.html, at
// the root), in which case it isn't published as a page at all; any other
// file becomes .html. null when not published.
export function publishedPath(rel, exists = f => fs.existsSync(f), root = ".") {
  const dir = path.posix.dirname(rel);
  if (path.posix.basename(rel) === "README.md") {
    const hasIndex = ["index.html", "index.md"].some(f => exists(path.join(root, dir, f)));
    return hasIndex ? null : (dir === "." ? "" : `${dir}/`);
  }
  return rel.replace(/\.md$/, ".html");
}

// Open Graph writes a locale as language_TERRITORY: ja → ja_JP
const ogLocale = code => {
  const l = new Intl.Locale(code).maximize();
  return `${l.language}_${l.region}`;
};

// The README and manual pages, each with its language and what it is the
// same page as in the other languages ("readme", "manual/07-settings.md")
function docFiles(root) {
  const files = [];
  for (const code of SUPPORTED_LOCALES) {
    const readme = code === DEFAULT_LOCALE ? "README.md" : `README.${code}.md`;
    if (fs.existsSync(path.join(root, readme))) files.push({ rel: readme, lang: code, same: "readme" });
    const dir = code === DEFAULT_LOCALE ? MANUAL : `${MANUAL}/${code}`;
    if (!fs.existsSync(path.join(root, dir))) continue;
    for (const f of fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith(".md")).sort()) {
      files.push({ rel: `${dir}/${f}`, lang: code, same: `manual/${f}` });
    }
  }
  return files;
}

// { "docs/user-manual/ja/07-settings.md": { lang, title, description, url,
//   alternates: [{ lang, url }], head } } for every published page
export async function docsMeta(root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..")) {
  const catalogs = {};
  for (const code of SUPPORTED_LOCALES) catalogs[code] = (await import(`../locales/${code}.js`)).default;

  const pages = docFiles(root)
    .map(p => ({ ...p, published: publishedPath(p.rel, f => fs.existsSync(f), root) }))
    .filter(p => p.published !== null)
    .map(p => ({ ...p, url: SITE_URL + p.published, md: fs.readFileSync(path.join(root, p.rel), "utf8") }));

  const manualContents = code => pages.find(p => p.lang === code && p.same === "manual/README.md");

  const out = {};
  for (const p of pages) {
    const app = catalogs[p.lang].app;
    const file = path.posix.basename(p.rel);
    let title, description;
    if (p.same === "readme") {
      title = `${app.title} · README`;
      description = app.description;
    } else if (file === "README.md") {
      title = heading(p.md);
      description = firstParagraph(p.md);
    } else {
      const contents = manualContents(p.lang);
      const manualTitle = contents ? heading(contents.md) : "Hearth";
      // "7. Settings" → "Settings": the number means little in a search result
      title = `${heading(p.md).replace(/^\d+\.\s*/, "")} · ${manualTitle}`;
      description = (contents && chapterSummaries(contents.md)[file]) || firstParagraph(p.md);
    }
    // A summary written after a colon starts in lower case
    description = shorten(description.charAt(0).toLocaleUpperCase(p.lang) + description.slice(1), p.lang);
    const alternates = pages
      .filter(q => q.same === p.same)
      .map(q => ({ lang: q.lang, url: q.url }));
    const english = alternates.find(a => a.lang === DEFAULT_LOCALE);
    const image = SITE_URL + `docs/social-preview${p.lang === DEFAULT_LOCALE ? "" : `-${p.lang}`}.png`;
    const tags = [
      `<title>${escape(title)}</title>`,
      `<meta name="description" content="${escape(description)}" />`,
      `<link rel="canonical" href="${p.url}" />`,
      // Only when the page exists in more than one language
      ...(alternates.length > 1 ? [
        ...alternates.map(a => `<link rel="alternate" hreflang="${a.lang}" href="${a.url}" />`),
        ...(english ? [`<link rel="alternate" hreflang="x-default" href="${english.url}" />`] : []),
      ] : []),
      `<meta property="og:title" content="${escape(title)}" />`,
      `<meta property="og:description" content="${escape(description)}" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:url" content="${p.url}" />`,
      `<meta property="og:site_name" content="Hearth" />`,
      `<meta property="og:locale" content="${ogLocale(p.lang)}" />`,
      ...alternates.filter(a => a.lang !== p.lang).map(a => `<meta property="og:locale:alternate" content="${ogLocale(a.lang)}" />`),
      `<meta property="og:image" content="${image}" />`,
      `<meta property="og:image:width" content="1280" />`,
      `<meta property="og:image:height" content="640" />`,
      `<meta property="og:image:alt" content="${escape(app["share-image-alt"])}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ];
    out[p.rel] = { lang: p.lang, title, description, url: p.url, alternates, head: tags.join("\n") };
  }
  return out;
}
