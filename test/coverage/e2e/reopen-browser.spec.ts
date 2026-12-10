import { expect, test, type BrowserContext, type BrowserType } from "@playwright/test";
import { addTask, attachScreenshot, covers, readList, taskItems } from "./task-list";

// Quitting a browser that runs on a kept profile ends its process, so the next
// launch on that profile is a fresh start that reads only what the profile kept.
async function startBrowser(browserType: BrowserType, profile: string, baseURL: string) {
  return browserType.launchPersistentContext(profile, { baseURL, locale: "en-US" });
}

async function openApp(context: BrowserContext) {
  const page = context.pages()[0] ?? (await context.newPage());
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeVisible();
  return page;
}

test(
  "TC-7 After the browser is closed and opened again the same tasks show in the same order",
  { tag: ["@R-11", "@AC-5"], annotation: [covers, { type: "level", description: "browser" }] },
  async ({ playwright, browserName }, testInfo) => {
    const browserType = playwright[browserName];
    const profile = testInfo.outputPath("profile");
    const baseURL = testInfo.project.use.baseURL!;

    const first = await startBrowser(browserType, profile, baseURL);
    const page = await openApp(first);
    await addTask(page, { title: "Water the tomatoes", due: { year: 2027, month: 6, day: 30 }, tags: ["garden"] });
    await addTask(page, { title: "Buy birthday card for Wren" });
    await addTask(page, {
      title: "Answer the Allotment Society email",
      due: { year: 2027, month: 2, day: 2 },
      tags: ["admin", "garden"],
    });
    const noted = await readList(page);
    await first.close();

    const second = await startBrowser(browserType, profile, baseURL);
    try {
      const reopened = await openApp(second);
      await expect(taskItems(reopened)).toHaveCount(3);
      const listed = await readList(reopened);
      expect(listed).toEqual(noted);
      expect(listed).toEqual([
        { title: "Water the tomatoes", due: "30 June 2027", tags: ["garden"] },
        { title: "Buy birthday card for Wren", due: null, tags: [] },
        { title: "Answer the Allotment Society email", due: "2 February 2027", tags: ["admin", "garden"] },
      ]);
      await attachScreenshot(reopened, testInfo, "AC-5 expected result");
    } finally {
      await second.close();
    }
  },
);
