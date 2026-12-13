# Translating Hearth

Hearth's words live in **`locales/<code>.js`**, one file per language. English (`locales/en.js`) is the source: every other language has the same keys. `i18n.js` looks the words up, and formats numbers and plurals the way each language writes them.

Everything the interface shows is in the catalog: about 400 messages. What stays in English on purpose: the product names (Hearth, WebLLM, WebGPU), model names and IDs, the instructions the personas give the model (small models follow English instructions best, and they already reply in the user's language), and the bug report sent to GitHub.

## Adding a language

1. Copy `locales/en.js` to `locales/<code>.js`. Use a [BCP 47](https://www.rfc-editor.org/info/bcp47) code: `id`, `de`, `pt-BR`, `zh-TW`.
2. Translate the **values**. Keep the keys and the `{placeholders}` exactly as they are; you may move a placeholder within the sentence.
3. Add the code to `SUPPORTED_LOCALES` in `i18n.js`.
4. Add `"./locales/<code>.js"` and `"./<code>/index.html"` to `SHELL_FILES` in `sw.js`, so the language works offline, and `"./locales/<code>.js"` and `"./<code>/index.html"` to `APP_FILES` in `app.js`, so updates reach it.
5. Run `npm run pages`. It writes `<code>/index.html`, the language's own page for search engines, and adds it to the other pages and `sitemap.xml` (see [Search engines](#search-engines)). Then run `npm run icons` to draw the language's link-preview card. If your language's script isn't in DM Sans (as Japanese isn't), the card needs a font for it: see `icons/build-social.cjs`.
6. Run `npm run test:unit`. It checks that your file has every English key, no extra ones, the same placeholders, and every plural form your language needs, and that the pages are up to date.

People choose the language in **Settings → Language**. Your language appears there under its own name (from the browser, e.g. "Deutsch") as soon as it is in `SUPPORTED_LOCALES`. With **Automatic**, the default, the app picks the first language in the browser's list that it ships, so a browser set to `pt-PT` gets `pt-BR` if that is the closest, and English when nothing matches. A missing message falls back to English, so a half-finished translation never shows a blank.

## Search engines

Search engines don't run the app, so each language has its own address whose HTML is already in that language: `https://bowo-prasetyo.github.io/web-llm/` for English and `…/web-llm/<code>/` for the others (`/id/`, `/ja/`).

* `npm run pages` (`tools/build-pages.js`) writes them: `index.html` (only the block between `<!-- page:start -->` and `<!-- page:end -->`), `<code>/index.html` and `sitemap.xml`. Each page gets, in its language, the title, description and link-preview text (`app.title`, `app.description`, `app.share-description`, `app.share-image-alt`), its own address (`canonical`), and an `hreflang` link to every language, plus `x-default`: the main page.
* `<code>/index.html` is a copy of `index.html` with `<html lang="<code>" data-page-language="<code>">` and `<base href="../">`, so it loads the same files. Edit `index.html` (outside the block) and run `npm run pages`; never edit the copies. A unit test fails if they're out of date.
* On a language's own page, the address decides: `/ja/` is always Japanese, whatever is saved, and visiting it saves nothing. Choosing another language there in Settings moves to that language's page (English and **Automatic** to the main page). The main page works as before: the saved choice, or the browser's languages.
* **The user manual and READMEs** are published by GitHub Pages too (Jekyll, Primer theme). `npm run pages` also writes `_data/docs.json` (`tools/docs-meta.js`), which `_layouts/default.html` reads, so each manual page and translated README says it is in its language (`<html lang>`), with a title from its first heading, a description in its language, and `hreflang` links to the same page in the other languages. A chapter's description is its one-line summary on that language's contents page (`docs/user-manual/<code>/README.md`), so keep those summaries short and written for searchers. Run `npm run pages` after changing a manual's headings or contents page; a unit test fails until you do.
* Write `app.description` for people searching in your language: what Hearth is, in the words they would search with, in about 150 characters.
* The link-preview card (`docs/social-preview-<code>.png`) shows `app.card-promise` and `app.card-proof` beside the name, with `\n` where each line breaks, and `about.powered-by` with the page's address. Run `npm run icons` to draw it: it fails, saying what to change, if the words don't fit. See [brand.md](brand.md#social-preview).

## Messages

```js
status: {
  "model-loaded": "Model loaded successfully",       // plain text
  "initializing-model": "Initializing {model}...",   // a placeholder
},
chats: {
  // a plural: chosen by {count}
  "count": { one: "{count} chat", other: "{count} chats" },
},
```

**Plurals.** Give the forms your language uses, from `zero`, `one`, `two`, `few`, `many` and `other` (see the [CLDR plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html)). Russian needs `one`, `few`, `many` and `other`; Japanese only `other`. An exact number such as `"=0": "No chats"` is used before the form.

**Numbers.** A number in a placeholder is written your language's way automatically (`1,234.5` in English, `1 234,5` in Russian).

**Right-to-left.** Arabic, Hebrew, Persian and Urdu set `<html dir="rtl">` automatically.

**Links, buttons and bold text inside a sentence.** Some messages have a placeholder that the page fills with markup, for example `"Suggested: {model}"`, where `{model}` is the model's name in bold, or `"Powered by {webllm}"`, where `{webllm}` is a link. Keep the placeholder; move it wherever your language needs it. A comment above such a message in `locales/en.js` says what it becomes.

## Translating the documentation

The README and the user manual can be translated too (Indonesian and Japanese are done):

* `README.<code>.md` next to `README.md`, and `docs/user-manual/<code>/` with **every** page of the English manual, same file names.
* Translate the headings too. Links to a heading (`#…`) follow the translated text, GitHub style: lower case, punctuation dropped, spaces become `-`. Update the links to match.
* Use the app's own words for anything on screen (`locales/<code>.js`), so readers find what the manual describes. Quote a label in bold exactly as the app shows it, letter case included, and write menu paths as **Settings → Replies**: `npm run test:unit` checks that each step of a path through the app's Settings is a label in that language, and that a bold phrase matching a label has the same letter case.
* When a label changes, add its old wording to [Retired terms](localization/GLOSSARY.md#retired-terms) in the glossary. The unit tests then fail wherever it is still used: in that language's catalog, README or manual.
* Keep code, commands, file names and model names as they are. Say at the top that the English version wins if they differ.
* Add a link to your language at the top of `README.md` and of `docs/user-manual/README.md`.
* Screenshots of the app in your language: add a scene to `tests/screenshots/docs.spec.js` (`npm run screenshots`). Only show model replies that a model really wrote.

`npm run test:unit` checks every link and heading anchor in the docs (`tests/unit/docs.spec.js`) and that your manual has every page.

## For developers

```js
import { t } from "./i18n.js";
t("status.ready-profile", { profile: name });   // in any module
```

In Vue templates use `$t("key", params)`, `$n(number)` and `$d(date, options)`. Templates re-render when the language changes.

For a sentence with markup inside, keep it one message and give each piece a slot:

<!-- {% raw %} -->
```html
<i18n-t path="health.suggested">
  <template #model><strong>{{ modelShortName(id) }}</strong></template>
</i18n-t>
```
<!-- {% endraw %} -->

`<i18n-t>` renders no wrapper element unless you pass `tag="span"`; other `{params}` go in `:params`.

- Put whole sentences in the catalog, never pieces glued together in code: word order differs between languages.
- Use a plural message for anything with a count; never `n === 1 ? "" : "s"`.
- Pass a number as a number (it gets formatted), and an ID or year as a string (it doesn't).
- Code that runs in the worker (`worker.js`, `context.js`) doesn't know the page's language: send a code and let the page translate (see `status.js`, and the `code` on errors from `context.js`).
- `tests/unit/i18n.spec.js` fails if the code uses a key that isn't in `locales/en.js`, or if a template has words outside the catalog.
- Keep code, model IDs and persona prompts for the model out of the catalog. The model prompts stay in English on purpose: small models follow English instructions best, and they already reply in the user's language.


## Translation quality

Before changing a locale, consult the shared [localization glossary](./localization/GLOSSARY.md) and [quality guidelines](./localization/QUALITY_GUIDELINES.md). These cover terminology, tone, token estimates, destructive actions, and the review checklist.
