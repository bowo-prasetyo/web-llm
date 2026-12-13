// The app's version, shown in Settings → This device and in problem
// reports. Bump it with each release, and add the changes to CHANGELOG.md.
export const APP_VERSION = "1.0.0";

// Where GitHub Pages publishes the app. The pages' links for search engines
// and link previews need it in full (tools/build-pages.js).
export const SITE_URL = "https://bowo-prasetyo.github.io/web-llm/";

export const REPO_URL = "https://github.com/bowo-prasetyo/web-llm";
export const ISSUES_URL = `${REPO_URL}/issues`;

// Instruments, the page that lists all of Bowo Prasetyo's apps. Settings
// links to it at the bottom. A plain link, with no tracking or query
// parameters. The page has an Indonesian and a Japanese version, so the link
// opens it in the app's language; any other language gets the English page.
export const INSTRUMENTS_URL = "https://bowo-prasetyo.github.io/projects/";
const INSTRUMENTS_FOLDER = { id: "id/", ja: "ja/" };

export function instrumentsUrl(locale) {
  return INSTRUMENTS_URL + (INSTRUMENTS_FOLDER[locale] ?? "");
}

// A link to a new GitHub issue with the problem form filled in from this
// device (field ids match .github/ISSUE_TEMPLATE/problem.yml). Opening it
// sends nothing: the person reviews the form on GitHub and submits it.
export function problemReportUrl({ version = APP_VERSION, browser = "", gpu = "", shaderF16 = null, model = "", webllm = "" } = {}) {
  const params = new URLSearchParams({
    template: "problem.yml",
    version,
    browser,
    gpu: gpu || "Unknown",
    f16: shaderF16 == null ? "Unknown" : (shaderF16 ? "Yes" : "No"),
    model: model || "None",
    webllm: webllm || "Unknown",
  });
  return `${ISSUES_URL}/new?${params}`;
}
