// Checking settings that come from a file or from storage, so each one has
// the type and range the app and the model expect. A number out of range
// becomes the nearest allowed one; anything of the wrong type is left out,
// which keeps the current (or default) value.
//
// Pure functions, no DOM: unit-tested on their own.

// [lowest, highest, whole number]: the same as the sliders in Settings
export const SETTING_RANGES = {
  temperature: [0, 2],
  max_tokens: [16, 2048, true],
  contextWindowSize: [512, 8192, true],
  top_p: [0.01, 1],
  frequency_penalty: [-2, 2],
  presence_penalty: [-2, 2],
  repetition_penalty: [1, 2],
  maxFileSizeMB: [1, 200, true],
};

// Longest prompt for the Custom persona that can be typed or imported
// (~2,700 tokens; the built-in ones are under 1,000 characters). Longer
// ones saved earlier are kept.
export const SYSTEM_PROMPT_MAX = 8000;

export function cleanSettings(saved) {
  const from = saved !== null && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const out = {};
  for (const [key, [min, max, whole]] of Object.entries(SETTING_RANGES)) {
    if (!Number.isFinite(from[key])) continue;
    const value = Math.min(max, Math.max(min, from[key]));
    out[key] = whole ? Math.round(value) : value;
  }
  if (typeof from.thinking === "boolean") out.thinking = from.thinking;
  if (Number.isInteger(from.settingsVersion) && from.settingsVersion > 0) out.settingsVersion = from.settingsVersion;
  for (const key of ["model", "system_prompt"]) {
    if (typeof from[key] === "string") out[key] = from[key];
  }
  // Kept as "" when it isn't text: having no persona at all means settings
  // from before personas existed (migrateSettings)
  if ("defaultPersona" in from) out.defaultPersona = typeof from.defaultPersona === "string" ? from.defaultPersona : "";
  return out;
}
