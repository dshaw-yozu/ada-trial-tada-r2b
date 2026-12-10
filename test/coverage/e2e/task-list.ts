import { expect, type Page, type TestInfo } from "@playwright/test";

export type DueDate = { year: number; month: number; day: number };

export type ListedTask = { title: string; due: string | null; tags: string[] };

// The paths of Build's change that these browser tests drive.
export const covers = { type: "covers", description: "src/App.tsx, src/tasks.ts, src/taskStorage.ts" };

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

export const isoDate = ({ year, month, day }: DueDate) => `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

export function tasksList(page: Page) {
  return page.getByRole("list", { name: "Tasks" });
}

export function taskItems(page: Page) {
  return tasksList(page).locator(":scope > li");
}

export function noTasksMessage(page: Page) {
  return page.getByText("No tasks yet", { exact: true });
}

// Types the day into the browser's own date input, as a user with an en-US
// browser does: month, day, then year, and checks the input took that day.
export async function pickDueDate(page: Page, due: DueDate) {
  const input = page.getByLabel("Due date (optional)");
  await input.focus();
  await page.keyboard.type(`${pad(due.month)}${pad(due.day)}${pad(due.year, 4)}`);
  await expect(input).toHaveValue(isoDate(due));
}

export async function addTask(page: Page, task: { title: string; due?: DueDate; tags?: string[] }) {
  const before = await taskItems(page).count();
  await page.getByLabel("Title").fill(task.title);
  if (task.due) await pickDueDate(page, task.due);
  if (task.tags) await page.getByLabel("Tags (optional, separated by commas)").fill(task.tags.join(", "));
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(taskItems(page)).toHaveCount(before + 1);
  await expect(taskItems(page).nth(before).locator(":scope > span").first()).toHaveText(task.title);
}

// What the list shows, task by task: its title, its due date as shown, and
// each tag as shown.
export async function readList(page: Page): Promise<ListedTask[]> {
  if ((await tasksList(page).count()) === 0) return [];
  return taskItems(page).evaluateAll((items) =>
    items.map((item) => ({
      title: item.querySelector(":scope > span")?.textContent ?? "",
      due: item.querySelector("time")?.textContent ?? null,
      tags: Array.from(item.querySelectorAll("ul li")).map((tag) => tag.textContent ?? ""),
    })),
  );
}

export async function attachScreenshot(page: Page, testInfo: TestInfo, name: string) {
  await testInfo.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
}
