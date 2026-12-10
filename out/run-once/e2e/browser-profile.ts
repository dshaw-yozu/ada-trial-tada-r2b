import { expect, type BrowserContext, type BrowserType } from "@playwright/test";

// A browser launched on a kept profile: closing it quits that browser, so the
// next launch on the same profile reads only what the profile kept.
export async function startBrowser(browserType: BrowserType, profile: string, baseURL: string) {
  return browserType.launchPersistentContext(profile, { baseURL, locale: "en-US" });
}

export async function openApp(context: BrowserContext) {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeVisible();
  return page;
}
