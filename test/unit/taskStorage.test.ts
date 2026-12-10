import { beforeEach, describe, expect, test } from "vitest";
import { STORAGE_KEY, loadTasks, saveTasks } from "../../src/taskStorage";
import type { Task } from "../../src/tasks";

const tasks: Task[] = [
  { title: "Water the tomatoes", dueDate: "2027-06-30", tags: ["garden"] },
  { title: "Buy birthday card for Wren", tags: [] },
  { title: "Answer the Allotment Society email", dueDate: "2027-02-02", tags: ["admin", "garden"] },
];

function refusingStorage(): Storage {
  return {
    ...window.localStorage,
    getItem: () => {
      throw new Error("storage is turned off");
    },
    setItem: () => {
      throw new Error("storage is full");
    },
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("loadTasks", () => {
  test("gives no tasks when nothing is stored", () => {
    expect(loadTasks()).toEqual([]);
  });

  test("gives back saved tasks in the order they were saved", () => {
    saveTasks(tasks);

    expect(loadTasks()).toEqual(tasks);
  });

  test("gives no tasks when the stored value is not JSON", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");

    expect(loadTasks()).toEqual([]);
  });

  test.each([
    ["an object, not a list", { title: "Fix the shed door", tags: [] }],
    ["a list holding a string", ["Fix the shed door"]],
    ["a list holding null", [null]],
    ["a task without a title", [{ tags: [] }]],
    ["a task with a numeric due date", [{ title: "Fix the shed door", dueDate: 20270314, tags: [] }]],
    ["a task without tags", [{ title: "Fix the shed door" }]],
    ["a task with a numeric tag", [{ title: "Fix the shed door", tags: [7] }]],
  ])("gives no tasks when the stored value is %s", (_name, stored) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    expect(loadTasks()).toEqual([]);
  });

  test("gives no tasks when the browser refuses to read storage", () => {
    expect(loadTasks(refusingStorage())).toEqual([]);
  });
});

describe("saveTasks", () => {
  test("replaces what was stored before", () => {
    saveTasks(tasks);
    saveTasks(tasks.slice(0, 1));

    expect(loadTasks()).toEqual(tasks.slice(0, 1));
  });

  test("does not throw when the browser refuses to store", () => {
    expect(() => saveTasks(tasks, refusingStorage())).not.toThrow();
  });
});
