# Hearth brand guide

A short guide for anyone writing about Hearth or changing how it looks.

<img src="../icons/hearth.svg" alt="The Hearth icon: an amber flame inside an arched hearth on a dark rounded square" width="128">

## The idea

A hearth is the warm place at the centre of a home, where the fire is kept. Hearth, the app, works the same way: the AI lives in your home (your browser, on your device), it's yours once it's downloaded, and it keeps going without anything from outside.

The app's personality is **a trustworthy companion that lives with you**: warm, plain-spoken and honest about what it can't do. It is not a powerful cloud AI tool.

## Words

| Part | Text | Where it's used |
|---|---|---|
| **Name** | Hearth | Everywhere. One word with a capital H. Never "HearthAI", "Hearth Chat" or "HEARTH" in running text (the uppercase style in the header and Settings is only a typeface treatment). |
| **Descriptor** | Private AI chat | After the name when people need to know what it is: page title "Hearth · Private AI chat", the header ("Private AI chat on this device"). |
| **Promise** | Private AI chat that lives in your browser. | The one-line description: README, manifest, page description. |
| **Proof line** | No server. No account. Works offline. | Show *why* it's private rather than only saying so: the welcome screen, README, store-style descriptions. |
| **Credit** | Powered by WebLLM | The README and the bottom of Settings, with a link to [WebLLM](https://github.com/mlc-ai/web-llm). WebLLM is the engine's name (by MLC), not part of the app's name. |

Write the way the app talks: short sentences, plain words, no hype. Don't promise more than is true. Say "nothing you type leaves your device", not "military-grade privacy".

## Icon

A flame inside an arched hearth with a base, in amber on a near-black rounded square.

* Source: [`icons/hearth.svg`](../icons/hearth.svg). The PNGs (favicon, app icons, the maskable Android icon and the Apple touch icon) are drawn from the same geometry by [`icons/build-icons.cjs`](../icons/build-icons.cjs): run `npm run icons` after changing it.
* The header draws the same mark inline in the amber text colour, so it follows the light and dark themes.
* The favicon leaves out the flame's dark core and draws the mark larger, so it stays clear at 16–32 px.
* Keep clear space around the mark of at least the width of the arch's stroke. Don't recolour the flame on its own, add effects, or put the mark on a busy background.

## Social preview

The card shown when the repository or the app is shared: on GitHub, in chat apps and on social sites. Each language has its own, in its own words.

<img src="social-preview.png" alt="The Hearth social preview: the flame-in-hearth mark in a soft amber glow on the left; on the right HEARTH, Private AI chat that lives in your browser, No server. No account. Works offline, and the site address with Powered by WebLLM" width="640">

<img src="social-preview-ja.png" alt="The Japanese card: the same layout, with ブラウザの中で動くプライベートAIチャット。, サーバーなし。アカウントなし。オフラインで動作。, and the Japanese page's address with WebLLMで動作" width="320"> <img src="social-preview-id.png" alt="The Indonesian card: the same layout, with Chat AI pribadi yang tinggal di browser Anda., Tanpa server. Tanpa akun. Bisa offline., and the Indonesian page's address with Didukung oleh WebLLM" width="320">

* [`docs/social-preview.png`](social-preview.png) (English, and the repository's card on GitHub), [`social-preview-id.png`](social-preview-id.png) and [`social-preview-ja.png`](social-preview-ja.png): 1280×640 (2:1, GitHub's recommended size), about 200 KB each. Drawn by [`icons/build-social.cjs`](../icons/build-social.cjs) from the same mark as the icons, with the app's own fonts; `npm run icons` redraws them with the icons.
* **Words:** from each language's catalog: `app.card-promise`, `app.card-proof` (`\n` is where a line breaks) and `about.powered-by`, with that language's own address. The script fails if the words wrap where the catalog doesn't break them, or run into the credit line; a unit test fails if a card is older than its words (they're written into the PNG as its Description).
* **Japanese** uses Noto Sans JP (from `@fontsource-variable/noto-sans-jp`, embedded so the card looks the same on any machine; only the parts holding the card's characters), slightly smaller and more open than DM Sans, with Latin letters still in DM Sans.
* **Layout:** the mark on the left in a soft amber glow (firelight from the hearth), then the name (DM Mono, uppercase), a short amber rule, the promise, the proof line, and the site address with the credit. Everything stays well inside the edges, so sites that crop to about 1.91:1 (LinkedIn, Facebook) cut nothing, and the name and promise stay readable at 400 px wide.
* **Always the dark background,** like the icon's tile: it matches the mark and stands out in both light and dark feeds.
* **On GitHub:** there is no API for it. Upload the PNG in the repository's **Settings → General → Social preview**.
* **For the app's pages:** each language's page (`index.html`, `id/index.html`, `ja/index.html`) links its own card as `og:image` (with `twitter:card` set to `summary_large_image`), so a link to the Japanese page shows the Japanese card.

## Colours

| Token | Dark theme | Light theme | Use |
|---|---|---|---|
| Amber (`--amber`) | `#ffab1a` | `#e89a12` | The mark, primary buttons, highlights |
| Amber text (`--amber-text`) | `#ffcc66` | `#8a5200` | The name in the header and Settings, amber text |
| Background (`--bg`) | `#0f0f0f` | `#f6f4ef` | Page background; the icon's tile is always the dark one |

All colours are tokens at the top of [`style.css`](../style.css).

## Type

* **DM Mono** (500, uppercase, wide letter spacing) for the name in the header and at the bottom of Settings.
* **DM Sans** for everything else.

Both are served with the app (`fonts/`, SIL Open Font License).
