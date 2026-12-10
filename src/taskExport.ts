import type { Task } from "./tasks";

export const EXPORT_FILE_NAME = "ta-da-tasks.json";

// Every task in list order, each with its title, due date and tags, as JSON in
// the same shape the app stores, so the file keeps all that a task holds.
export function exportTasks(tasks: Task[]): string {
  return JSON.stringify(tasks, null, 2);
}

// Has the browser save the tasks as a file. The link is added to the page while
// it is clicked, since some browsers only download from a link on the page, and
// its address is freed once the click has handed the file to the browser.
export function downloadTasks(tasks: Task[]): void {
  const file = new Blob([exportTasks(tasks)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = EXPORT_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
