# Localization glossary

This glossary is the shared terminology reference for Hearth. English is the source catalog; translations should preserve the product meaning rather than mirror English word order.

| Concept | English | Indonesian (id) | Japanese (ja) | Guidance |
|---|---|---|---|---|
| Chat session | chat / conversation | chat / percakapan | チャット / 会話 | Use **chat** for the named UI object and **conversation** for the exchange or its contents. Keep the distinction consistent within a screen. |
| Model embedding | embedding model | model embedding | 埋め込みモデル | Prefer the established technical term; do not translate embedding literally into an unfamiliar phrase. |
| Hardware acceleration | hardware acceleration | akselerasi perangkat keras | ハードウェアアクセラレーション | Use the full term in explanatory UI; sentence case in English and Indonesian. |
| Context capacity | context window / context length | jendela konteks / panjang konteks | コンテキスト長 | Prefer **context window** in English UI; Japanese uses コンテキスト長. Explain that it is the amount of conversation and attached material the model can process at once. |
| Generation temperature | temperature | temperatur | 温度 | This is a model sampling parameter, not physical temperature. Explain its effect on randomness/variation where space permits. |
| Token | token | token | トークン | Retain the technical term. Do not equate a token with a word or character universally. |
| Smart model tier | Smart | Cerdas | 高性能 | Translate the capability tier by meaning, not as a personality trait. |
| Clear current conversation | Clear Conversation | Hapus percakapan | 会話を削除 | This action deletes the current chat after confirmation. Do not translate it as a harmless visual clear/reset. |
| Delete chat | Delete chat | Hapus chat | チャットを削除 | Use for explicit destructive removal. Preserve confirmation language. |
| Continue generation | Continue | Lanjutkan | 続ける | Keep the button label short and consistent. |

## Locale-specific notes

- **Indonesian:** Use natural, standard Indonesian in explanatory text. Prefer *perangkat keras*, *model embedding*, and *kata bahasa Inggris* where an estimate specifically means English words. Avoid unexplained abbreviations such as *rb* in user-facing limits.
- **Japanese:** Use です・ます調 for explanatory sentences and concise labels for controls. Use established katakana technical terms consistently. Distinguish チャット (the saved object) from 会話 (the conversational content) where the distinction matters.
- Product names, model names, WebGPU, WebLLM, and quantization identifiers such as q4f16/q4f32 remain unchanged.

When a term has no natural one-to-one equivalent, prioritize a clear explanation over literal consistency. Update this file when a deliberate terminology decision changes.

## Retired terms

Words the app no longer shows. When a label or term changes, add its old wording here: `tests/unit/docs.spec.js` then fails if it comes back in that language's app text (`locales/<code>.js`), README or user manual. Matching is case-sensitive, and whole words only, except in Japanese.

| Language | Retired | Use instead |
|---|---|---|
| en | Hardware Acceleration | Hardware acceleration |
| id | Akselerasi Hardware | Akselerasi perangkat keras |
| id | Hapus Percakapan | Hapus percakapan |
| id | penyematan | model embedding |
| id | Pintar | Cerdas |
| ja | コンテキストウィンドウ | コンテキスト長 |
