import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { EXPORT_FILE_NAME, downloadTasks, exportTasks } from "../../src/taskExport";
import type { Task } from "../../src/tasks";

const tasks: Task[] = [
  { title: "Water the tomatoes", dueDate: "2027-06-30", tags: ["garden"] },
  { title: "Buy birthday card for Wren", tags: [] },
  { title: "Answer the Allotment Society email", dueDate: "2027-02-02", tags: ["admin", "garden"] },
];

describe("exportTasks", () => {
  test("holds every task in order, with its title, due date and tags", () => {
    expect(JSON.parse(exportTasks(tasks))).toEqual(tasks);
  });

  test("gives a task with no due date no due date", () => {
    const [exported] = JSON.parse(exportTasks([{ title: "Sort the recycling", tags: [] }]));

    expect(exported).toEqual({ title: "Sort the recycling", tags: [] });
  });

  test("keeps tasks that share a title, and tags that repeat", () => {
    const repeated: Task[] = [
      { title: "Fix the shed door", tags: ["diy", "diy"] },
      { title: "Fix the shed door", tags: ["diy", "diy"] },
    ];

    expect(JSON.parse(exportTasks(repeated))).toEqual(repeated);
  });

  test("gives an empty list when there are no tasks", () => {
    expect(JSON.parse(exportTasks([]))).toEqual([]);
  });
});

describe("downloadTasks", () => {
  let files: Blob[];
  let clicked: { href: string; download: string; onPage: boolean }[];

  beforeEach(() => {
    vi.useFakeTimers();
    files = [];
    clicked = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
      files.push(file as Blob);
      return `blob:http://localhost/file-${files.length}`;
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ href: this.href, download: this.download, onPage: this.isConnected });
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("has the browser save a JSON file of every task", async () => {
    downloadTasks(tasks);

    expect(clicked).toEqual([{ href: "blob:http://localhost/file-1", download: EXPORT_FILE_NAME, onPage: true }]);
    expect(files).toHaveLength(1);
    expect(files[0].type).toBe("application/json");
    expect(JSON.parse(await files[0].text())).toEqual(tasks);
  });

  test("leaves no link on the page and frees the file's address once it is saved", () => {
    downloadTasks(tasks);

    expect(document.querySelectorAll("a")).toHaveLength(0);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:http://localhost/file-1");
  });
});
