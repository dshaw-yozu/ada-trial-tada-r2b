import { expect, test } from "@playwright/test";
import {
  addTask,
  attachScreenshot,
  covers,
  noTasksMessage,
  readList,
  taskItems,
  tasksList,
} from "../../../test/coverage/e2e/task-list";
import { openApp, startBrowser } from "./browser-profile";

test.use({ locale: "en-US" });

const level = { type: "level", description: "browser" };

test(
  "TC-2 A task with only a title is accepted and listed",
  { tag: ["@R-2", "@AC-3"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(noTasksMessage(page)).toBeVisible();

    await addTask(page, { title: "Call the plumber about the boiler" });

    await expect(taskItems(page)).toHaveCount(1);
    await expect(taskItems(page).first().locator(":scope > span").first()).toHaveText(
      "Call the plumber about the boiler",
    );
    // No field asked for more: neither optional field is marked required.
    await expect(page.getByLabel("Due date (optional)")).not.toHaveAttribute("required");
    await expect(page.getByLabel("Tags (optional, separated by commas)")).not.toHaveAttribute("required");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await attachScreenshot(page, testInfo, "AC-3 expected result");
  },
);

test(
  "TC-3 A title-only task shows no made-up due date or empty tag",
  { tag: ["@R-2", "@AC-3"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await addTask(page, { title: "Call the plumber about the boiler" });

    const task = taskItems(page).first();
    await expect(task).toHaveText("Call the plumber about the boiler");
    await expect(task.locator("time")).toHaveCount(0);
    await expect(task.getByRole("list", { name: "Tags" })).toHaveCount(0);
    await expect(task.getByRole("listitem")).toHaveCount(0);
    const listText = await tasksList(page).innerText();
    for (const placeholder of ["Invalid Date", "undefined", "null", "NaN", "1970", "Due"]) {
      expect(listText).not.toContain(placeholder);
    }
    await attachScreenshot(page, testInfo, "AC-3 expected result");
  },
);

test(
  "TC-4 Tasks with two tags and with five tags each show every tag they were given, and only those",
  { tag: ["@R-2", "@AC-4"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await addTask(page, { title: "Plan the allotment layout", tags: ["garden", "spring"] });
    await addTask(page, {
      title: "Pack for the Lakeside trip",
      tags: ["travel", "packing", "camping", "weekend", "family"],
    });

    const tagsOf = (index: number) =>
      taskItems(page).nth(index).getByRole("list", { name: "Tags" }).getByRole("listitem");
    await expect(tagsOf(0)).toHaveText(["garden", "spring"]);
    await expect(tagsOf(1)).toHaveText(["travel", "packing", "camping", "weekend", "family"]);
    expect(await readList(page)).toEqual([
      { title: "Plan the allotment layout", due: null, tags: ["garden", "spring"] },
      { title: "Pack for the Lakeside trip", due: null, tags: ["travel", "packing", "camping", "weekend", "family"] },
    ]);
    await attachScreenshot(page, testInfo, "AC-4 expected result");
  },
);

test(
  "TC-5 The due date shows the same day the user picked, in time zones either side of UTC",
  { tag: ["@R-2", "@AC-2"], annotation: [covers, level] },
  async ({ browser }, testInfo) => {
    for (const timezoneId of ["America/Los_Angeles", "Pacific/Auckland"]) {
      const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, locale: "en-US", timezoneId });
      try {
        const page = await context.newPage();
        await page.goto("/");
        expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(timezoneId);

        await addTask(page, { title: "Renew the parking permit", due: { year: 2027, month: 1, day: 3 } });

        await expect(taskItems(page).first().locator("time")).toHaveText("3 January 2027");
        await attachScreenshot(page, testInfo, `AC-2 expected result in ${timezoneId}`);
      } finally {
        await context.close();
      }
    }
  },
);

test(
  "TC-6 After a page reload the list is the same",
  { tag: ["@R-2", "@R-11", "@AC-1"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await addTask(page, {
      title: "Book the bike service at Spokes and Co",
      due: { year: 2027, month: 4, day: 21 },
      tags: ["bike", "maintenance"],
    });
    await addTask(page, { title: "Sort the recycling" });
    const before = await readList(page);

    await page.reload();

    await expect(taskItems(page)).toHaveCount(2);
    const after = await readList(page);
    expect(after).toEqual(before);
    expect(after).toEqual([
      { title: "Book the bike service at Spokes and Co", due: "21 April 2027", tags: ["bike", "maintenance"] },
      { title: "Sort the recycling", due: null, tags: [] },
    ]);
    await attachScreenshot(page, testInfo, "AC-1 expected result");
  },
);

test(
  "TC-8 Tasks added across two browser sessions are all kept, in the order they were added",
  { tag: ["@R-11", "@AC-5"], annotation: [covers, level] },
  async ({ playwright, browserName }, testInfo) => {
    const browserType = playwright[browserName];
    const profile = testInfo.outputPath("profile");
    const baseURL = testInfo.project.use.baseURL!;

    const first = await startBrowser(browserType, profile, baseURL);
    const firstPage = await openApp(first);
    await addTask(firstPage, { title: "Sort the recycling" });
    await addTask(firstPage, { title: "Fix the shed door" });
    await first.close();

    const second = await startBrowser(browserType, profile, baseURL);
    const secondPage = await openApp(second);
    await expect(taskItems(secondPage)).toHaveCount(2);
    await addTask(secondPage, { title: "Order seed potatoes" });
    const beforeLastClose = await readList(secondPage);
    await second.close();

    const third = await startBrowser(browserType, profile, baseURL);
    try {
      const page = await openApp(third);
      await expect(taskItems(page)).toHaveCount(3);
      const listed = await readList(page);
      expect(listed).toEqual(beforeLastClose);
      expect(listed.map((task) => task.title)).toEqual(["Sort the recycling", "Fix the shed door", "Order seed potatoes"]);
      await attachScreenshot(page, testInfo, "AC-5 expected result");
    } finally {
      await third.close();
    }
  },
);

test(
  "TC-9 A user with no tasks sees a short message instead of an empty list",
  { tag: ["@R-2", "@AC-6"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "Tasks" })).toBeVisible();

    await expect(noTasksMessage(page)).toBeVisible();
    await expect(tasksList(page)).toHaveCount(0);
    await attachScreenshot(page, testInfo, "AC-6 expected result");
  },
);

test(
  "TC-10 The no-tasks message goes once a task is added, and stays gone after a reload",
  { tag: ["@R-2", "@AC-6"], annotation: [covers, level] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(noTasksMessage(page)).toBeVisible();

    await addTask(page, { title: "Ring the vet about Biscuit" });
    await expect(noTasksMessage(page)).toHaveCount(0);

    await page.reload();
    await expect(taskItems(page)).toHaveText(["Ring the vet about Biscuit"]);
    await expect(noTasksMessage(page)).toHaveCount(0);
    await expect(page.getByText(/no tasks/i)).toHaveCount(0);
    await attachScreenshot(page, testInfo, "AC-6 expected result");
  },
);
