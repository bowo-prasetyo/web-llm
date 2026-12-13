// Each language's own address (/id/, /ja/): the address decides the
// language, the app works there as on the main page, and choosing another
// language in Settings moves to that language's address.
import { test, expect } from "../support/fixtures.js";

test.use({ fakeWorker: true, downloaded: "SmolLM2-135M-Instruct-q0f32-MLC" });

const languagePref = page => page.evaluate(() => localStorage.getItem("webllm-language"));
const html = page => page.evaluate(() => ({ lang: document.documentElement.lang, title: document.title }));
const path = page => new URL(page.url()).pathname + new URL(page.url()).hash;

async function openSettings(page) {
  await page.click(".header-actions .icon-btn:last-child");
  await expect(page.locator(".settings-page")).toBeVisible();
}

test("/ja/ opens in Japanese, even in an English browser with English chosen", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("webllm-language", "en");
      sessionStorage.setItem("seeded", "1");
    }
  });
  await page.goto("/ja/");
  // The app's files load from the main folder: the model loads, as usual
  await expect(page.locator(".status-text")).toContainText("モデルを読み込みました");
  await expect(page.locator(".welcome-title")).not.toBeEmpty();
  expect(await html(page)).toEqual({ lang: "ja", title: "Hearth · プライベートAIチャット" });
  // Visiting saves nothing: the main page stays English
  expect(await languagePref(page)).toBe("en");

  // Moving around the app keeps the address
  await openSettings(page);
  expect(path(page)).toBe("/ja/#/settings");
  await expect(page.locator(".settings-title")).toHaveText("設定");
  await expect(page.locator(".language-select")).toHaveValue("ja");
  await page.click(".back-btn");
  expect(path(page)).toBe("/ja/#/");

  await page.goto("/");
  await expect(page.locator(".status-text")).toContainText("Model loaded successfully");
  expect(await html(page)).toMatchObject({ lang: "en" });
});

test("on /id/, choosing Japanese moves to /ja/, on the same screen, and is remembered", async ({ page }) => {
  await page.goto("/id/");
  await expect(page.locator(".status-text")).toContainText("Model berhasil dimuat");
  await openSettings(page);
  await expect(page.locator(".language-select")).toHaveValue("id");

  await page.locator(".language-select").selectOption("ja");
  await page.waitForURL(/\/ja\/#\/settings$/);
  await expect(page.locator(".settings-title")).toHaveText("設定");
  expect(await languagePref(page)).toBe("ja");
  expect(await html(page)).toMatchObject({ lang: "ja" });
});

test("on /ja/, English and Automatic go to the main page", async ({ page }) => {
  await page.goto("/ja/");
  await openSettings(page);
  await page.locator(".language-select").selectOption("en");
  await page.waitForURL(u => u.pathname === "/" && u.hash === "#/settings");
  await expect(page.locator(".settings-title")).toHaveText("Settings");
  expect(await languagePref(page)).toBe("en");

  await page.goto("/ja/#/settings");
  await expect(page.locator(".settings-title")).toHaveText("設定");
  await page.locator(".language-select").selectOption("auto");
  await page.waitForURL(u => u.pathname === "/" && u.hash === "#/settings");
  // Automatic, in an English browser
  await expect(page.locator(".settings-title")).toHaveText("Settings");
  expect(await languagePref(page)).toBeNull();
});

test("choosing the page's own language just remembers it", async ({ page }) => {
  await page.goto("/ja/#/settings");
  await expect(page.locator(".settings-title")).toHaveText("設定");
  await page.locator(".language-select").selectOption("en");
  await page.waitForURL(u => u.pathname === "/");
  await page.goto("/ja/#/settings");
  await expect(page.locator(".language-select")).toHaveValue("ja");
  await page.locator(".language-select").selectOption("ja");
  expect(await languagePref(page)).toBe("ja");
  expect(path(page)).toBe("/ja/#/settings");
});

test.describe("in a Japanese browser", () => {
  test.use({ locale: "ja-JP" });

  test("the main page still follows the browser", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".status-text")).toContainText("モデルを読み込みました");
    expect(await html(page)).toMatchObject({ lang: "ja" });
    // …while its address stays the main one, whose head is English for
    // search engines (they don't run the app in Japanese)
    expect(path(page)).toBe("/#/");
  });

  test("/id/ opens in Indonesian", async ({ page }) => {
    await page.goto("/id/");
    await expect(page.locator(".status-text")).toContainText("Model berhasil dimuat");
    expect(await html(page)).toMatchObject({ lang: "id" });
  });
});
