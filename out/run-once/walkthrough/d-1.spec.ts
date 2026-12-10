import { expect, test, type Page } from "@playwright/test";
import {
  addTask,
  covers,
  noTasksMessage,
  readList,
  taskItems,
  tasksList,
} from "../../../test/coverage/e2e/task-list";
import { openApp, startBrowser } from "../e2e/browser-profile";

test.use({ video: "on", locale: "en-US", launchOptions: { slowMo: 150 } });

test(
  "walkthrough D-1",
  {
    tag: ["@R-2", "@R-11", "@AC-1", "@AC-2", "@AC-3", "@AC-4", "@AC-5", "@AC-6"],
    annotation: [covers, { type: "level", description: "browser" }],
  },
  async ({ page, playwright, browserName }, testInfo) => {
    const began = Date.now();
    async function step(criterion: string, testCase: string, body: () => Promise<void>, shot: () => Promise<Buffer>) {
      const start = Date.now() - began;
      await body();
      await testInfo.attach(criterion, { body: await shot(), contentType: "image/png" });
      testInfo.annotations.push({ type: "mark", description: `${criterion} ${testCase} ${start}-${Date.now() - began}` });
    }
    const screen = (on: Page) => () => on.screenshot({ fullPage: true });

    await page.goto("/");

    // R-2: adding tasks and seeing them listed.
    await step("AC-6", "TC-9", async () => {
      await expect(noTasksMessage(page)).toBeVisible();
      await expect(tasksList(page)).toHaveCount(0);
    }, screen(page));

    await step("AC-3", "TC-2", async () => {
      await addTask(page, { title: "Call the plumber about the boiler" });
      await expect(taskItems(page).last()).toHaveText("Call the plumber about the boiler");
      await expect(noTasksMessage(page)).toHaveCount(0);
    }, screen(page));

    await step("AC-2", "TC-1", async () => {
      await addTask(page, {
        title: "Return library books to Elmfield branch",
        due: { year: 2027, month: 3, day: 14 },
        tags: ["errands", "books"],
      });
      const task = taskItems(page).last();
      await expect(task.locator("time")).toHaveText("14 March 2027");
      await expect(task.getByRole("list", { name: "Tags" }).getByRole("listitem")).toHaveText(["errands", "books"]);
    }, screen(page));

    await step("AC-4", "TC-4", async () => {
      await addTask(page, { title: "Plan the allotment layout", tags: ["garden", "spring"] });
      await addTask(page, { title: "Pack for the Lakeside trip", tags: ["travel", "packing", "camping", "weekend", "family"] });
      const tagsOf = (index: number) => taskItems(page).nth(index).getByRole("list", { name: "Tags" }).getByRole("listitem");
      await expect(tagsOf(2)).toHaveText(["garden", "spring"]);
      await expect(tagsOf(3)).toHaveText(["travel", "packing", "camping", "weekend", "family"]);
    }, screen(page));

    // R-11: the list is kept.
    await step("AC-1", "TC-6", async () => {
      await addTask(page, {
        title: "Book the bike service at Spokes and Co",
        due: { year: 2027, month: 4, day: 21 },
        tags: ["bike", "maintenance"],
      });
      await addTask(page, { title: "Sort the recycling" });
      const before = await readList(page);
      await page.reload();
      await expect(taskItems(page)).toHaveCount(before.length);
      expect(await readList(page)).toEqual(before);
    }, screen(page));

    // A real quit and restart happens in a browser of its own on a kept profile,
    // which this recording cannot film, so its two screens are shown here.
    let reopenedShot = Buffer.alloc(0);
    await step("AC-5", "TC-7", async () => {
      const browserType = playwright[browserName];
      const profile = testInfo.outputPath("profile");
      const baseURL = testInfo.project.use.baseURL!;

      const first = await startBrowser(browserType, profile, baseURL);
      const before = await openApp(first);
      await addTask(before, { title: "Water the tomatoes", due: { year: 2027, month: 6, day: 30 }, tags: ["garden"] });
      await addTask(before, { title: "Buy birthday card for Wren" });
      await addTask(before, { title: "Answer the Allotment Society email", due: { year: 2027, month: 2, day: 2 }, tags: ["admin", "garden"] });
      const noted = await readList(before);
      const beforeShot = await before.screenshot({ fullPage: true });
      await first.close();

      const second = await startBrowser(browserType, profile, baseURL);
      try {
        const reopened = await openApp(second);
        await expect(taskItems(reopened)).toHaveCount(3);
        expect(await readList(reopened)).toEqual(noted);
        reopenedShot = await reopened.screenshot({ fullPage: true });
      } finally {
        await second.close();
      }

      const img = (shot: Buffer) => `data:image/png;base64,${shot.toString("base64")}`;
      await page.setContent(`
        <h1>AC-5: browser quit and started again on the same profile</h1>
        <div style="display:flex;gap:16px">
          <figure><figcaption>Before the browser was quit</figcaption><img width="600" src="${img(beforeShot)}"></figure>
          <figure><figcaption>After it was started again</figcaption><img width="600" src="${img(reopenedShot)}"></figure>
        </div>`);
      await expect(page.getByText("After it was started again")).toBeVisible();
    }, async () => reopenedShot);
  },
);
