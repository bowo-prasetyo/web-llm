# Localization quality guidelines

## Source and scope

- `locales/en.js` is the source catalog. Keep every locale structurally aligned with it.
- Preserve message meaning, placeholders, plural behavior, units, numerical limits, warnings, and destructive-action semantics.
- Persona/system prompts may intentionally remain English when documented as model instructions; do not treat them as missing UI translations.
- Generated language pages and localized documentation should be regenerated or reviewed whenever their source content changes.

## Writing standards

1. Follow [GLOSSARY.md](./GLOSSARY.md) for product terminology.
2. Translate intent, not English syntax. Prefer idiomatic, concise UI language.
3. Keep explanatory Indonesian natural and standard; use Japanese です・ます調 for explanatory text and concise control labels.
4. Use sentence case consistently unless a proper name or established label requires otherwise.
5. Keep technical terms stable within a screen. Explain specialized terms on first use when users need the explanation to act safely.
6. Avoid abbreviations in user-facing copy unless they are widely understood and space-constrained.
7. Keep punctuation, ellipses, quotation marks, spacing around units, and full-width Japanese punctuation consistent with the locale.

## Numbers, tokens, and units

- A token is not universally a word or a character. Any word estimate based on tokens is approximate and specifically based on English-language text.
- Label the estimate as an **English-word equivalent** in every locale. Do not imply that the estimate predicts Indonesian or Japanese word counts.
- Preserve exact token counts and model limits. Localize number formatting, not the underlying value.
- For Japanese, retain the clarification that one token often corresponds to roughly one or two Japanese characters as an approximation, not a guarantee.

## Destructive and reversible actions

- Distinguish clearing a text field, clearing a view, resetting settings, removing an attachment, and deleting a saved chat.
- If an action deletes chat history or attachments, use a delete/remove label and show the confirmation that accurately describes what will be lost.
- Never soften a destructive action into a harmless-sounding “clear” label.

## Review and testing checklist

For every locale change:

- [ ] The message reads naturally when viewed in the actual UI, not only in isolation.
- [ ] All placeholders and plural forms are preserved.
- [ ] Technical terms match the glossary.
- [ ] The tone is consistent with the locale.
- [ ] Counts, units, ranges, and warnings retain their source meaning.
- [ ] Destructive actions accurately describe their effect.
- [ ] Long labels fit narrow/mobile layouts and remain accessible to screen readers.
- [ ] The unit suite and relevant browser tests pass.

Automated checks can catch missing keys, placeholder drift, and selected terminology guardrails. They cannot certify fluency, cultural suitability, or layout fit; native-speaker review remains necessary for a release-quality sign-off.
