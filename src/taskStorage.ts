import type { Task } from "./tasks";

export const STORAGE_KEY = "ta-da.tasks";

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const { title, dueDate, tags } = value as Record<string, unknown>;
  return (
    typeof title === "string" &&
    (dueDate === undefined || typeof dueDate === "string") &&
    Array.isArray(tags) &&
    tags.every((tag) => typeof tag === "string")
  );
}

// Returns the saved tasks in the order they were saved, or none when nothing
// readable is stored. Storage is looked up inside the try, since a browser that
// blocks sites from saving data throws on reading window.localStorage itself.
export function loadTasks(storage?: Storage): Task[] {
  try {
    const stored = (storage ?? window.localStorage).getItem(STORAGE_KEY);
    if (stored === null) return [];
    const tasks: unknown = JSON.parse(stored);
    return Array.isArray(tasks) && tasks.every(isTask) ? tasks : [];
  } catch {
    return [];
  }
}

// Keeps the page working when the browser refuses to store them, such as when
// storage is full or turned off: the tasks then last only until the page closes.
export function saveTasks(tasks: Task[], storage?: Storage): void {
  try {
    (storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Nothing more to do: the list on screen is still right.
  }
}
