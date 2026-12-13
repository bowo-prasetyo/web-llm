// The documentation's links: every relative link points to a file that
// exists, and every #anchor to a heading in it (GitHub's anchor rules), in
// the English docs and their translations. Translated headings change the
// anchors, so this catches a link left pointing at the English one.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(new URL("../..", import.meta.url).pathname);

function markdownFiles() {
  const out = fs.readdirSync(ROOT).filter(f => /^README(\.[\w-]+)?\.md$/.test(f)).map(f => path.join(ROOT, f));
  const walk = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".md")) out.push(p);
    }
  };
  walk(path.join(ROOT, "docs"));
  return out;
}

// GitHub's heading anchors: lower case, punctuation dropped (letters in any
// script, digits, spaces, "-" and "_" kept), spaces become "-", and a
// repeated heading gets "-1", "-2", …
export function anchors(markdown) {
  const seen = new Map();
  const out = new Set();
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
    const m = !fenced && /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const text = m[1].replace(/<[^>]+>/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
    const base = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
    const n = seen.get(base) || 0;
    seen.set(base, n + 1);
    out.add(n ? `${base}-${n}` : base);
  }
  return out;
}

// [text](target) and <img src="target">, outside code
function links(markdown) {
  const text = markdown.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const found = [];
  for (const m of text.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) found.push(m[1]);
  for (const m of text.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) found.push(m[1]);
  return found.filter(l => !/^[a-z][\w+.-]*:/i.test(l)); // not http:, mailto:, …
}

test("anchors follow GitHub's rules", () => {
  expect([...anchors("# Export / Import\n## Max Tokens\n## Max Tokens\n### Apa itu “token”?")])
    .toEqual(["export--import", "max-tokens", "max-tokens-1", "apa-itu-token"]);
});

test("every link in the docs points to a file and heading that exist", () => {
  const broken = [];
  const files = markdownFiles();
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    for (const link of links(source)) {
      const [target, hash] = link.split("#");
      const dest = target ? path.resolve(path.dirname(file), decodeURI(target)) : file;
      const where = `${path.relative(ROOT, file)} → ${link}`;
      if (!fs.existsSync(dest)) { broken.push(`${where} (no such file)`); continue; }
      if (hash && dest.endsWith(".md") && !anchors(fs.readFileSync(dest, "utf8")).has(decodeURIComponent(hash))) {
        broken.push(`${where} (no such heading)`);
      }
    }
  }
  expect(broken).toEqual([]);
});

test("each translated manual has every page of the English one", () => {
  const manual = path.join(ROOT, "docs/user-manual");
  const pages = fs.readdirSync(manual).filter(f => f.endsWith(".md")).sort();
  const translations = fs.readdirSync(manual, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
  for (const code of translations) {
    expect(fs.readdirSync(path.join(manual, code)).filter(f => f.endsWith(".md")).sort(), code).toEqual(pages);
    expect(fs.existsSync(path.join(ROOT, `README.${code}.md`)), `README.${code}.md`).toBe(true);
  }
});

// ── On-screen words ───────────────────────────────────────────────────────
// The READMEs and manuals quote the app's labels so readers can find them
// (docs/translating.md: "Use the app's own words"). When a label changes in
// locales/<code>.js, these checks find the docs still quoting the old one.

// The language a README or manual page is written in, or null for other
// docs (developer notes, release notes, the localization guides)
function docLanguage(file) {
  const rel = path.relative(ROOT, file).split(path.sep).join("/");
  let m;
  if (rel === "README.md") return "en";
  if ((m = /^README\.([\w-]+)\.md$/.exec(rel))) return m[1];
  if ((m = /^docs\/user-manual\/([\w-]+)\/[^/]+\.md$/.exec(rel))) return m[1];
  if (/^docs\/user-manual\/[^/]+\.md$/.test(rel)) return "en";
  return null;
}

const withoutCode = markdown => markdown.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");

// Every message of a catalog, as it appears on screen: placeholders such as
// " ({count})" or "（{count}）" dropped, since the docs name the button, not its count
export function screenLabels(catalog) {
  const out = new Set();
  const walk = o => {
    for (const v of Object.values(o)) {
      if (typeof v !== "string") { walk(v); continue; }
      out.add(v.trim());
      out.add(v.replace(/\s*[(（]\{[^}]+\}[)）]|\{[^}]+\}/g, "").trim());
    }
  };
  walk(catalog);
  return out;
}

// Sections of other software's Settings that the docs walk through (the
// browser's, GitHub's), so a path through them isn't the app's
const OTHER_SETTINGS = new Set([
  "Pages",                                                    // GitHub
  "Privacy and security", "Privasi dan keamanan", "プライバシーとセキュリティ", // Chrome
]);

// Problems with the labels quoted in one page: bold menu paths through the
// app's Settings ("**Settings → Replies → Context Window**") whose steps
// aren't labels, and bold phrases that are a label in different letter case
export function labelProblems(markdown, { labels, settings }) {
  const lower = new Map([...labels].map(l => [l.toLowerCase(), l]));
  const problems = [];
  for (const [, inner] of withoutCode(markdown).matchAll(/\*\*([^*\n]+?)\*\*/g)) {
    const bold = inner.trim();
    if (bold.includes("→")) {
      const steps = bold.split("→").map(s => s.trim());
      if (steps[0] !== settings || OTHER_SETTINGS.has(steps[1])) continue;
      for (const step of steps) {
        if (!labels.has(step)) problems.push(`**${bold}**: "${step}" isn't on screen${lower.has(step.toLowerCase()) ? ` (it says "${lower.get(step.toLowerCase())}")` : ""}`);
      }
    } else if (/\s/.test(bold) && !labels.has(bold) && lower.has(bold.toLowerCase())) {
      problems.push(`**${bold}**: the app says "${lower.get(bold.toLowerCase())}"`);
    }
  }
  return problems;
}

// docs/localization/GLOSSARY.md → Retired terms: [{ code, retired, now }]
export function retiredTerms(glossary) {
  const section = glossary.split(/^## Retired terms\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  return section.split("\n")
    .map(line => line.match(/^\|\s*([\w-]+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/))
    .filter(m => m && /^[a-z]/.test(m[1]))
    .map(([, code, retired, now]) => ({ code, retired, now }));
}

// Case-sensitive; whole words, except in scripts written without spaces
export function containsTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(term)) return text.includes(term);
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
}

test("label checks: menu paths, letter case and retired words", () => {
  const labels = new Set(["Settings", "Replies", "Context Window", "Forget check results", "Clear Conversation"]);
  const check = md => labelProblems(md, { labels, settings: "Settings" });
  expect(check("Open **Settings → Replies → Context Window**.")).toEqual([]);
  expect(check("**Settings → Replies → Memory**")).toEqual(['**Settings → Replies → Memory**: "Memory" isn\'t on screen']);
  expect(check("**Settings → replies**")).toEqual(['**Settings → replies**: "replies" isn\'t on screen (it says "Replies")']);
  expect(check("Tap **Clear conversation**.")).toEqual(['**Clear conversation**: the app says "Clear Conversation"']);
  // Emphasis, other apps' Settings and code are left alone
  expect(check("This is **not** a **chat app**. **Settings → Pages**, `**Settings → Foo**`")).toEqual([]);
  expect(check("**Settings → Privacy and security → Site settings**")).toEqual([]);
  expect([...screenLabels({ a: { b: "Forget check results ({count})" } })]).toContain("Forget check results");
  expect([...screenLabels({ a: { b: "チェック結果を消去（{count}）" } })]).toContain("チェック結果を消去");

  expect(retiredTerms("# G\n## Retired terms\n\n| Language | Retired | Use instead |\n|---|---|---|\n| id | Pintar | Cerdas |\n\n## Next\n| x | y | z |"))
    .toEqual([{ code: "id", retired: "Pintar", now: "Cerdas" }]);
  expect(containsTerm("Pilih Pintar.", "Pintar")).toBe(true);
  expect(containsTerm("lebih pintar", "Pintar")).toBe(false);
  expect(containsTerm("Pintarnya", "Pintar")).toBe(false);
  expect(containsTerm("コンテキストウィンドウを大きく", "コンテキストウィンドウ")).toBe(true);
});

test("the docs quote the app's labels as the app shows them, in their language", async () => {
  const problems = [];
  let checked = 0;
  for (const file of markdownFiles()) {
    const code = docLanguage(file);
    if (!code) continue;
    const catalog = (await import(`../../locales/${code}.js`)).default;
    const found = labelProblems(fs.readFileSync(file, "utf8"), { labels: screenLabels(catalog), settings: catalog.settings.title });
    problems.push(...found.map(p => `${path.relative(ROOT, file)}: ${p}`));
    checked++;
  }
  expect(checked).toBeGreaterThan(30);
  expect(problems).toEqual([]);
});

test("retired words (docs/localization/GLOSSARY.md) are gone from the app and the docs", async () => {
  const terms = retiredTerms(fs.readFileSync(path.join(ROOT, "docs/localization/GLOSSARY.md"), "utf8"));
  expect(terms.length).toBeGreaterThan(0);
  const texts = {};
  for (const file of markdownFiles()) {
    const code = docLanguage(file);
    if (code) (texts[code] ??= []).push([path.relative(ROOT, file), withoutCode(fs.readFileSync(file, "utf8"))]);
  }
  const found = [];
  for (const { code, retired, now } of terms) {
    const catalog = (await import(`../../locales/${code}.js`)).default;
    const sources = [[`locales/${code}.js`, [...screenLabels(catalog)].join("\n")], ...(texts[code] ?? [])];
    for (const [where, text] of sources) {
      if (containsTerm(text, retired)) found.push(`${where}: "${retired}" (now "${now}")`);
    }
  }
  expect(found).toEqual([]);
});
