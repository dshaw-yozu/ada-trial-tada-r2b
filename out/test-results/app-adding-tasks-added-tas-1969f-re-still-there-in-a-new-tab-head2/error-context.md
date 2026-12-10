# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: test/e2e/app.spec.ts >> adding tasks >> added tasks are listed with their due date and tags, and are still there in a new tab
- Location: test/e2e/app.spec.ts:30:3

# Error details

```
Error: page.goto: SEC_ERROR_UNKNOWN_ISSUER
Call log:
  - navigating to "https://qa-1.ada.test/", waiting until "load"

```

# Page snapshot

```yaml
- article [ref=e3]:
  - generic [ref=e5]:
    - heading "Be careful. Something doesn’t look right." [level=1] [ref=e6]
    - paragraph [ref=e7]:
      - text: Nightly spotted a potentially serious security issue with
      - strong [ref=e8]: qa-1.ada.test
      - text: . Someone pretending to be the site could try to steal things like credit card info, passwords, or emails.
    - generic [ref=e9]:
      - button "Advanced" [ref=e11]
      - button "Go back (Recommended)" [ref=e15]
```

# Test source

```ts
  1  | import { expect, test, type Page } from "@playwright/test";
  2  | 
  3  | test("the app opens on its heading", async ({ page }) => {
  4  |   await page.goto("/");
  5  | 
  6  |   await expect(page).toHaveTitle("Ta-Da tasks");
  7  |   await expect(page.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeVisible();
  8  | });
  9  | 
  10 | test.describe("adding tasks", () => {
  11 |   // West of UTC, so a due date shown in the browser's own time zone shows a day early.
  12 |   test.use({ timezoneId: "America/Los_Angeles" });
  13 | 
  14 |   async function addTask(page: Page, title: string, dueDate = "", tags = "") {
  15 |     await page.getByLabel("Title").fill(title);
  16 |     await page.getByLabel("Due date (optional)").fill(dueDate);
  17 |     await page.getByLabel("Tags (optional, separated by commas)").fill(tags);
  18 |     await page.getByRole("button", { name: "Add task" }).click();
  19 |   }
  20 | 
  21 |   async function expectListed(page: Page) {
  22 |     const tasks = page.getByRole("list", { name: "Tasks" }).locator(":scope > li");
  23 |     await expect(tasks).toHaveCount(2);
  24 |     await expect(tasks.nth(0)).toContainText("Return library books to Elmfield branch Due 14 March 2027");
  25 |     await expect(tasks.nth(0).getByRole("list", { name: "Tags" }).getByRole("listitem")).toHaveText(["errands", "books"]);
  26 |     await expect(tasks.nth(1)).toHaveText("Call the plumber about the boiler");
  27 |     await expect(page.getByText("No tasks yet")).toHaveCount(0);
  28 |   }
  29 | 
  30 |   test(
  31 |     "added tasks are listed with their due date and tags, and are still there in a new tab",
  32 |     { tag: "@D-1" },
  33 |     async ({ context, page }) => {
> 34 |       await page.goto("/");
     |                  ^ Error: page.goto: SEC_ERROR_UNKNOWN_ISSUER
  35 |       await expect(page.getByText("No tasks yet")).toBeVisible();
  36 | 
  37 |       await addTask(page, "Return library books to Elmfield branch", "2027-03-14", "errands, books");
  38 |       await addTask(page, "Call the plumber about the boiler");
  39 |       await expectListed(page);
  40 | 
  41 |       // A new tab shares only what the browser keeps for the site, not what one tab holds.
  42 |       await page.close();
  43 |       const reopened = await context.newPage();
  44 |       await reopened.goto("/");
  45 |       await expectListed(reopened);
  46 |     },
  47 |   );
  48 | });
  49 | 
```