export type Task = {
  title: string;
  // A calendar day as YYYY-MM-DD, as a date input gives it.
  dueDate?: string;
  tags: string[];
};

export function parseTags(input: string): string[] {
  return input
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
}

// Returns null when the title is blank, since a task needs a title.
export function createTask(title: string, dueDate: string, tags: string): Task | null {
  const trimmedTitle = title.trim();
  if (trimmedTitle === "") return null;

  const task: Task = { title: trimmedTitle, tags: parseTags(tags) };
  if (dueDate !== "") task.dueDate = dueDate;
  return task;
}

// Formats the day in UTC so the shown day never shifts with the browser's time zone.
// A stored value that is not a real day, such as one another app wrote, is shown
// as it is, since formatting an invalid date throws and would blank the page.
export function formatDueDate(dueDate: string): string {
  const parts = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (parts === null) return dueDate;
  const [year, month, day] = parts.slice(1).map(Number);
  // Set the year on its own: Date.UTC reads years 0 to 99 as 1900 to 1999.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return dueDate;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    date,
  );
}
