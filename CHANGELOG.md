# Changelog

What changed in each version of Hearth. The version is shown in
**Settings → This device**.

## [Unreleased]

### Added
- **The user manual in your language in search results**: each page of the Indonesian and Japanese manual (and the translated READMEs) now tells search engines and link previews its language, with a title and description in that language and links to the same page in the other languages. All manual pages are in `sitemap.xml`.
- **Link previews in your language**: a link to the Indonesian or Japanese page shows a preview card in that language, with its own address.
- **Hearth in your language in search results**: each language has its own address, [/id/](https://bowo-prasetyo.github.io/web-llm/id/) and [/ja/](https://bowo-prasetyo.github.io/web-llm/ja/), whose title, description and link preview are in that language, so search engines can list it and a shared link opens in it. The pages point to each other, and `sitemap.xml` lists them all. The main address still follows your choice or your browser.
- **Instruments in your language**: the link at the bottom of Settings opens Instruments, the page of all Bowo Prasetyo's apps, in Indonesian or Japanese when the app is in that language, and in English otherwise.
- **Settings → Language**: choose the language of the app, or keep **Automatic** to follow the browser. More languages can be added (see [docs/translating.md](docs/translating.md)).
- **Bahasa Indonesia**: the whole app in Indonesian. Browsers set to Indonesian get it automatically.
- **日本語 (Japanese)**: the whole app in Japanese. Browsers set to Japanese get it automatically.
- The README and the user manual in Indonesian ([README.id.md](README.id.md), [docs/user-manual/id/](docs/user-manual/id/README.md)) and Japanese ([README.ja.md](README.ja.md), [docs/user-manual/ja/](docs/user-manual/ja/README.md)).
- Links to Hearth show a preview card (the mark, the name and what Hearth is) in chat apps and on social sites.
- The bottom of Settings links to [Instruments](https://bowo-prasetyo.github.io/projects/), the page of all Bowo Prasetyo's apps, in every language.

### Security
- **Images in replies are shown as links.** Before, an image was loaded as soon as the reply appeared, so a malicious document or imported chat could make the browser send part of a chat to another address. The page now also has a policy that blocks loading from, and contacting, any other address.
- **No code from CDNs.** Vue, WebLLM, PDF.js and the other libraries are now served with the app (`lib/`), unchanged from their npm packages. The program each model runs on, downloaded from GitHub, is checked against a known hash.
- **Imported chats are checked.** Damaged chats are skipped and counted, and the rest are imported; before, one could make the whole import fail, or be imported and not open. A question without an answer is no longer sent to the model when the imported chat is opened, and an imported document can't replace one of another chat.
- Text in attached documents is marked for the model as something to read, not to follow. This makes hidden instructions in a document less likely to work, but can't rule them out.

- **Imported settings are checked**: a value of the wrong type is ignored, and a number out of range becomes the nearest allowed one. Bad values saved earlier are repaired when the app opens.

### Changed
- On phones, tablets and computers with little memory, attached files can be at most 50 MB, whatever **Max Upload Size** says, because a PDF has to fit in memory. Where the browser doesn't say how much memory there is, Settings warns about sizes above that, and Hearth asks before it reads a PDF that large. A file that only claims to be a PDF is refused without reading all of it.
- A document with too much text is refused as soon as the limit is reached, instead of after reading all of it, which could use up the memory on phones.
- On computers, Hearth fills the window: the header, status line and message bar span the whole width instead of a narrow strip in the middle, while messages stay in a comfortable reading column (Settings too). The chat list now sits beside the chat from 1024px wide, so it also does on laptops with display scaling (such as 1366px at 125%).
- Dates in the chat list follow the app's language (in your browser's regional style, such as 7 Nov in a British English browser).
- Counts read naturally: "Exported 1 session" instead of "1 session(s)".
- On phones, **Clear** and **Attach** in the chat toolbar show only their icons, so the model menu stays readable.
- On phones, a header tagline too long for the screen ends with "…" instead of pushing the Settings button off screen.

### Fixed
- On phones, attaching a PDF is less likely to close the page: the model is paused while the PDF is read and indexed, then loaded again, and the search model is closed after each use. If the page still closes, Hearth explains why when it opens again. If the PDF can't be used (for example a scan without text), a message says so.
- Slow devices no longer get "No reply" so easily after a question about a document: the time limit starts when the model begins reading and is longer for longer questions. Phones and slow models also get only the parts of a long document that match the question.
- In browsers that can't use IndexedDB (some private windows), importing chats no longer pushes out chats already there, and the message says what wasn't kept: chats that didn't fit, older messages, and documents, which last only until the page is closed or reloaded. Attaching a document there says so too.
- When a persona's instructions are what doesn't fit the model's context window, the error says so, instead of asking for a shorter message. Instructions for the Custom persona can be up to 8,000 characters.
- An import of chats that fails partway (for example because storage is full) now adds nothing, so importing the same file again works. Before, some chats could be added without their documents, and trying again skipped them.
- The status line under the header switches language along with the rest of the app. Before, after choosing another language in **Settings → Language**, it kept the last message (such as "Choose a model to start") in the old language until a new one was shown.
- On the website, a code sample in [docs/translating.md](docs/translating.md) (a sentence with markup inside) was missing the model name it shows; it now appears in full.
- In Japanese, the length of an attached document is counted in 万 (5.1万文字) instead of thousands (51千文字). English and Indonesian show one decimal for short ones (2.3K).
- In Japanese, the confirmation for resetting reply settings now calls the context setting コンテキスト長, as Settings does.
- Writing speed and the "~N words" counter count words correctly in Japanese, Chinese and Thai (written without spaces). Before, a whole sentence counted as one word, so speed was rarely measured and, when it was, a smaller model could be suggested for no reason.

## [1.0.0] - 2026-11-05

The first release: Hearth, a private AI chat that lives in your browser.

### Tested on
- Chrome and Edge on a Windows laptop with an Intel GPU (whose 16-bit math is broken: the app detects it and uses 32-bit models), including the first-run picker in a fresh browser, offline use and reloading while offline.
- Chrome on a low-end Android phone: only the smallest model (SmolLM2 360M) fits its memory; larger ones close the page, which the app handles. Offline works.
- **Not tested yet:** Safari (iPhone, iPad and Mac) and Firefox. Please use **Report a problem** if something doesn't work there.

### Name and look
- The app is called **Hearth** (it was "Private AI Chat"): a new name, an icon of a flame in an arched hearth, and the promise "No server. No account. Works offline." on the welcome screen.
- Installed apps are named "Hearth" on the home screen (they were "AI Chat").
- Settings ends with the name, version, a link to the source code and "Powered by WebLLM".
- Exported files are named `hearth-settings-….json` and `hearth-chats-….json`. Files exported before still import, and saved chats and settings are kept.

### Chat
- Chat with an AI model that runs on your own GPU (WebGPU). No server, no account; messages, chats and documents never leave your device.
- Replies stream in and are formatted: headings, lists, tables, links, and highlighted code with a Copy button.
- Copy any reply; regenerate or retry the last one; Stop at any time.
- A reply cut off by its length limit, or one that stops making progress, ends with a note and a **Continue** button.
- Replies that collapse into junk (including word salad from many languages, and output that shows nothing, such as blank lines or invisible characters) or keep repeating a sentence are stopped and explained; the word counter counts only words you can see.
- Reasoning models (Qwen3, Qwen3.5 with thinking on, DeepSeek-R1) show their reasoning folded away as "Thought process".

### Personas
- Friendly, Precise, Writer, Coder and Brainstorm, or your own instructions (Custom). Chosen per chat and switchable mid-conversation.
- Personas gently correct mistakes instead of agreeing, and stay consistent with what they said earlier.
- Personas know their name is Hearth, and that Hearth is an open-source app whose replies come from an open AI model running in it, so "What's your name?" and "Who made you?" get a true answer.
- Personas know they run on your device and keep working offline, and what they can and can't access (only your messages and attached documents; no voice, web, emails or files), so they can answer "Do you work without internet?", "Where is my data sent?" or "Can you read my emails?" truthfully.

### Models
- 55 open models from 135M to 9B parameters, including Qwen3.5, Llama 3, Phi-4-mini, Gemma, Mistral and OLMo 2.
- First-run picker: choose what it's for (chat, coding, writing) and a size (Fast, Balanced, Smart); it picks a model that works on your device.
- A quick check after a model's first load catches GPUs with broken 16-bit math and offers a version that works.
- Shows how fast the model writes on your device, and suggests a smaller one when it's slow.
- Honest about small models: they often get facts wrong, and the app says so.
- The tiniest models (SmolLM2 135M and 360M, and TinyLlama) are kept for testing, last in the model menu under "Tiny (for testing; very limited answers)".
- Download progress with time left and Cancel; downloaded models are marked ✓. Sizes shown are real download sizes (the GPU memory a model needs is larger and used only for memory decisions).

### Chats and documents
- Multiple chats, saved automatically in the browser (IndexedDB), with search across all of them.
- Attach PDF, text or Markdown documents to a chat and ask about them; large ones are searched for the parts that match each question.
- Export and import chats and settings to move them to another browser.

### Works anywhere
- Works offline after the first visit; installable as an app on desktop and phone.
- Recovers when the browser takes the GPU away (common on phones after the app was in the background): the model reloads from the device and the message is answered.
- After a GPU crash the app never switches models by itself: the reply so far is kept, and the same dialog explains and offers a lighter model.
- Warns before downloading a model that probably won't fit in the browser's storage (private windows allow very little), explains a full disk in plain language instead of "Quota exceeded", and asks the browser to keep downloaded models. **Settings → This device → Storage** shows usage and the browser's limit.
- Remembers when a model closed the page (usually out of memory on phones): it isn't loaded again automatically, a lighter model is offered, and the model menu marks it.
- On phones the picker's Fast choice is Llama 3.2 1B, which needs about 1 GB of GPU memory.
- After a crash the app suggests the next smaller model (Llama 3.2 1B → Gemma 3 1B → SmolLM2 360M), and the picker tells phone users that many phones can only run the Tiny models.
- Light and dark themes, following the device or chosen in Settings.
- Keyboard and screen-reader friendly; docked chat list on wide screens, a drawer on phones.
- Fonts are served with the app: nothing is requested from third parties except the model and library downloads.
- **Report a problem** in Settings → This device opens a GitHub issue form with your browser, GPU and model filled in.

[1.0.0]: https://github.com/bowo-prasetyo/web-llm/releases/tag/v1.0.0
