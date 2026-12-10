import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  addTask,
  attachScreenshot,
  covers,
  noTasksMessage,
  readList,
  taskItems,
} from "../../../test/coverage/e2e/task-list";

test.use({ locale: "en-US" });

const level = { type: "level", description: "browser" };

test(
  "TC-11 Tasks added in two open tabs are both kept after a reload",
  {
    tag: ["@R-11", "@AC-1", "@AC-5"],
    annotation: [
      covers,
      level,
      { type: "added", description: "Review comment C-1 said a second open tab saved its list over the first. Build fixed it, and this checks the fix in a real browser, where storage events cross tabs." },
      { type: "given", description: "A user has the app open in two tabs of the same browser, with no tasks yet." },
      { type: "when", description: "They add Water the tomatoes in the first tab, then Fix the shed door in the second, then reload the first tab." },
      { type: "then", description: "Both tabs list Water the tomatoes then Fix the shed door, and the reloaded tab still does." },
    ],
  },
  async ({ context }, testInfo) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await first.goto("/");
    await second.goto("/");

    await addTask(first, { title: "Water the tomatoes" });
    await expect(taskItems(second)).toHaveText(["Water the tomatoes"]);
    await addTask(second, { title: "Fix the shed door" });
    await expect(taskItems(first)).toHaveText(["Water the tomatoes", "Fix the shed door"]);

    await first.reload();
    await expect(taskItems(first)).toHaveText(["Water the tomatoes", "Fix the shed door"]);
    await attachScreenshot(first, testInfo, "AC-1 expected result after reload");
  },
);

test(
  "TC-12 A browser that blocks sites from saving data still opens the app with an empty list",
  {
    tag: ["@R-11", "@AC-6"],
    annotation: [
      covers,
      level,
      { type: "added", description: "Code review raised that loadTasks and saveTasks read window.localStorage outside their try, and the Build gate noted it as a follow-up. T-2 asks for an empty list when stored data is unreadable." },
      { type: "given", description: "A user's Chromium is set to not allow sites to save data, so reading localStorage throws SecurityError." },
      { type: "when", description: "They open the app." },
      { type: "then", description: "The page shows its heading, the add-task form and the No tasks yet message, not a blank page." },
    ],
  },
  async ({ playwright, browserName }, testInfo) => {
    test.skip(browserName !== "chromium", "The site-data setting is set through a Chromium profile.");
    const profile = testInfo.outputPath("profile");
    await mkdir(path.join(profile, "Default"), { recursive: true });
    await writeFile(
      path.join(profile, "Default", "Preferences"),
      JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 } } }),
    );
    // The full Chromium build, which reads the profile's content settings.
    const context = await playwright.chromium.launchPersistentContext(profile, {
      channel: "chromium",
      baseURL: testInfo.project.use.baseURL,
      locale: "en-US",
    });
    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(`${error.name}: ${error.message}`));
      await page.goto("/");

      // The set-up holds: this browser refuses the page its storage.
      const storage = await page.evaluate(() => {
        try {
          void window.localStorage;
          return "allowed";
        } catch (error) {
          return (error as Error).name;
        }
      });
      expect(storage).toBe("SecurityError");

      await attachScreenshot(page, testInfo, "what the user sees with site data blocked");
      await testInfo.attach("page errors", { body: errors.join("\n") || "none", contentType: "text/plain" });
      await expect(page.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeVisible({ timeout: 5000 });
      await expect(noTasksMessage(page)).toBeVisible();
    } finally {
      await context.close();
    }
  },
);

test(
  "TC-13 A due date typed with a two-digit year shows the year that was typed",
  {
    tag: ["@R-2", "@AC-2"],
    annotation: [
      covers,
      level,
      { type: "added", description: "Review comment C-2 said formatDueDate shows years 0 to 99 as 1900 to 1999. A user who types 27 for the year in the date input reaches it." },
      { type: "given", description: "A user opens the app with no tasks yet." },
      { type: "when", description: "They add Renew the parking permit and type 03, 14 and 27 into the due date, which the date input holds as 0027-03-14." },
      { type: "then", description: "The task shows the day the input held, 14 March 27, not 14 March 1927." },
    ],
  },
  async ({ page }, testInfo) => {
    await page.goto("/");
    const input = page.getByLabel("Due date (optional)");
    await page.getByLabel("Title").fill("Renew the parking permit");
    await input.focus();
    await page.keyboard.type("031427");
    await page.getByLabel("Tags (optional, separated by commas)").focus();
    await expect(input).toHaveValue("0027-03-14");
    await page.getByRole("button", { name: "Add task" }).click();

    const due = taskItems(page).first().locator("time");
    await expect(due).toHaveAttribute("datetime", "0027-03-14");
    await attachScreenshot(page, testInfo, "AC-2 a two-digit year as shown");
    await expect(due).not.toHaveText(/1927/);
    await expect(due).toHaveText(/^14 March (0{0,2}27)$/);
  },
);

test(
  "TC-14 In WebKit a task with a due date and tags shows all three, and stays after a reload",
  {
    tag: ["@R-2", "@R-11", "@AC-1", "@AC-2"],
    annotation: [
      covers,
      level,
      { type: "added", description: "The runner config runs this run's own tests in Chromium only, and AC-2 asks for each browser's own date input. WebKit is the second engine that reaches the QA app; Firefox refuses its certificate." },
      { type: "given", description: "A user opens the app in WebKit with no tasks yet." },
      { type: "when", description: "They add Return library books to Elmfield branch, due 14 March 2027, tagged errands and books, then reload." },
      { type: "then", description: "The task shows its title, 14 March 2027, errands and books, before and after the reload." },
    ],
  },
  async ({ playwright }, testInfo) => {
    const browser = await playwright.webkit.launch();
    try {
      const page = await browser.newPage({ baseURL: testInfo.project.use.baseURL, locale: "en-US" });
      await page.goto("/");
      await expect(noTasksMessage(page)).toBeVisible();

      await page.getByLabel("Title").fill("Return library books to Elmfield branch");
      await page.getByLabel("Due date (optional)").fill("2027-03-14");
      await page.getByLabel("Tags (optional, separated by commas)").fill("errands, books");
      await page.getByRole("button", { name: "Add task" }).click();

      const expected = [{ title: "Return library books to Elmfield branch", due: "14 March 2027", tags: ["errands", "books"] }];
      await expect(taskItems(page)).toHaveCount(1);
      expect(await readList(page)).toEqual(expected);

      await page.reload();
      await expect(taskItems(page)).toHaveCount(1);
      expect(await readList(page)).toEqual(expected);
      await attachScreenshot(page, testInfo, "AC-2 expected result in WebKit");
    } finally {
      await browser.close();
    }
  },
);
