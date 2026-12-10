import { expect, test } from "@playwright/test";
import { addTask, attachScreenshot, covers, noTasksMessage, readList, taskItems } from "./task-list";

test.use({ locale: "en-US" });

test(
  "TC-1 A task added with a title, a due date and tags shows all three in the list",
  { tag: ["@R-2", "@AC-2"], annotation: [covers, { type: "level", description: "browser" }] },
  async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(noTasksMessage(page)).toBeVisible();

    await addTask(page, {
      title: "Return library books to Elmfield branch",
      due: { year: 2027, month: 3, day: 14 },
      tags: ["errands", "books"],
    });

    const task = taskItems(page).first();
    await expect(taskItems(page)).toHaveCount(1);
    await expect(task.locator(":scope > span").first()).toHaveText("Return library books to Elmfield branch");
    await expect(task.locator("time")).toHaveText("14 March 2027");
    await expect(task.getByRole("list", { name: "Tags" }).getByRole("listitem")).toHaveText(["errands", "books"]);
    expect(await readList(page)).toEqual([
      { title: "Return library books to Elmfield branch", due: "14 March 2027", tags: ["errands", "books"] },
    ]);
    await expect(noTasksMessage(page)).toHaveCount(0);

    await attachScreenshot(page, testInfo, "AC-2 expected result");
  },
);
