import { expect, test, type Page } from "@playwright/test";

test("the app opens on its heading", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Ta-Da tasks");
  await expect(page.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeVisible();
});

test.describe("adding tasks", () => {
  // West of UTC, so a due date shown in the browser's own time zone shows a day early.
  test.use({ timezoneId: "America/Los_Angeles" });

  async function addTask(page: Page, title: string, dueDate = "", tags = "") {
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Due date (optional)").fill(dueDate);
    await page.getByLabel("Tags (optional, separated by commas)").fill(tags);
    await page.getByRole("button", { name: "Add task" }).click();
  }

  async function expectListed(page: Page) {
    const tasks = page.getByRole("list", { name: "Tasks" }).locator(":scope > li");
    await expect(tasks).toHaveCount(2);
    await expect(tasks.nth(0)).toContainText("Return library books to Elmfield branch Due 14 March 2027");
    await expect(tasks.nth(0).getByRole("list", { name: "Tags" }).getByRole("listitem")).toHaveText(["errands", "books"]);
    await expect(tasks.nth(1)).toHaveText("Call the plumber about the boiler");
    await expect(page.getByText("No tasks yet")).toHaveCount(0);
  }

  test(
    "added tasks are listed with their due date and tags, and are still there in a new tab",
    { tag: "@D-1" },
    async ({ context, page }) => {
      await page.goto("/");
      await expect(page.getByText("No tasks yet")).toBeVisible();

      await addTask(page, "Return library books to Elmfield branch", "2027-03-14", "errands, books");
      await addTask(page, "Call the plumber about the boiler");
      await expectListed(page);

      // A new tab shares only what the browser keeps for the site, not what one tab holds.
      await page.close();
      const reopened = await context.newPage();
      await reopened.goto("/");
      await expectListed(reopened);
    },
  );
});
