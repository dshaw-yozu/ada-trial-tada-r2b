import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { App } from "../../src/App";
import { STORAGE_KEY, saveTasks } from "../../src/taskStorage";
import type { Task } from "../../src/tasks";

function addTask(title: string, dueDate = "", tags = "") {
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText(/Due date/), { target: { value: dueDate } });
  fireEvent.change(screen.getByRole("textbox", { name: /Tags/ }), { target: { value: tags } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
}

// Each task's own item, leaving out the items of its tag list.
function listedTasks() {
  return Array.from(screen.getByRole("list", { name: "Tasks" }).children) as HTMLElement[];
}

beforeEach(() => {
  window.localStorage.clear();
});

test("the app shows its name as the page's heading", () => {
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeDefined();
});

test("with no tasks the list shows a short message", () => {
  render(<App />);

  expect(screen.getByText("No tasks yet")).toBeDefined();
  expect(screen.queryByRole("list", { name: "Tasks" })).toBeNull();
});

test("a task added with a title, a due date and tags shows all three", () => {
  render(<App />);

  addTask("Return library books to Elmfield branch", "2027-03-14", "errands, books");

  const [task] = listedTasks();
  expect(within(task).getByText("Return library books to Elmfield branch")).toBeDefined();
  expect(within(task).getByText("14 March 2027")).toBeDefined();
  const tags = within(within(task).getByRole("list", { name: "Tags" })).getAllByRole("listitem");
  expect(tags.map((tag) => tag.textContent)).toEqual(["errands", "books"]);
  expect(screen.queryByText("No tasks yet")).toBeNull();
});

test("a task added with only a title is listed with no due date and no tags", () => {
  render(<App />);

  addTask("Call the plumber about the boiler");

  const [task] = listedTasks();
  expect(task.textContent).toBe("Call the plumber about the boiler");
  expect(within(task).queryByRole("list", { name: "Tags" })).toBeNull();
});

test("each task shows every tag it was given, and only those", () => {
  render(<App />);

  addTask("Plan the allotment layout", "", "garden, spring");
  addTask("Pack for the Lakeside trip", "", "travel, packing, camping, weekend, family");

  const tagsOf = (task: HTMLElement) =>
    within(within(task).getByRole("list", { name: "Tags" }))
      .getAllByRole("listitem")
      .map((tag) => tag.textContent);
  const [allotment, trip] = listedTasks();
  expect(tagsOf(allotment)).toEqual(["garden", "spring"]);
  expect(tagsOf(trip)).toEqual(["travel", "packing", "camping", "weekend", "family"]);
});

test("tasks are listed in the order they were added", () => {
  render(<App />);

  addTask("Water the tomatoes");
  addTask("Buy birthday card for Wren");
  addTask("Answer the Allotment Society email");

  expect(listedTasks().map((task) => task.textContent)).toEqual([
    "Water the tomatoes",
    "Buy birthday card for Wren",
    "Answer the Allotment Society email",
  ]);
});

test("a blank title adds no task", () => {
  render(<App />);

  addTask("   ", "2027-03-14", "errands");

  expect(screen.getByText("No tasks yet")).toBeDefined();
  expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
});

test("the form is cleared after a task is added", () => {
  render(<App />);

  addTask("Fix the shed door", "2027-05-09", "diy");

  expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("");
  expect((screen.getByLabelText(/Due date/) as HTMLInputElement).value).toBe("");
  expect((screen.getByRole("textbox", { name: /Tags/ }) as HTMLInputElement).value).toBe("");
});

test("added tasks are still listed, in order, when the app opens again", () => {
  const { unmount } = render(<App />);
  addTask("Book the bike service at Spokes and Co", "2027-04-21", "bike, maintenance");
  addTask("Sort the recycling");
  unmount();

  render(<App />);

  const [bike, recycling] = listedTasks();
  expect(within(bike).getByText("Book the bike service at Spokes and Co")).toBeDefined();
  expect(within(bike).getByText("21 April 2027")).toBeDefined();
  expect(within(bike).getByText("bike")).toBeDefined();
  expect(within(bike).getByText("maintenance")).toBeDefined();
  expect(recycling.textContent).toBe("Sort the recycling");
});

test("a task added after reopening is kept with the tasks saved before", () => {
  saveTasks([
    { title: "Sort the recycling", tags: [] },
    { title: "Fix the shed door", tags: [] },
  ]);
  const { unmount } = render(<App />);
  addTask("Order seed potatoes");
  unmount();

  render(<App />);

  expect(listedTasks().map((task) => task.textContent)).toEqual([
    "Sort the recycling",
    "Fix the shed door",
    "Order seed potatoes",
  ]);
});

// What the browser does in this tab when another tab of the app saves its tasks.
function saveInAnotherTab(tasks: Task[]) {
  saveTasks(tasks);
  fireEvent(window, new StorageEvent("storage", { key: STORAGE_KEY }));
}

test("a task saved in another tab is listed here and kept when this tab adds one", () => {
  const { unmount } = render(<App />);

  saveInAnotherTab([{ title: "Ring the vet about Biscuit", tags: [] }]);
  expect(listedTasks().map((task) => task.textContent)).toEqual(["Ring the vet about Biscuit"]);

  addTask("Order seed potatoes");
  unmount();
  render(<App />);

  expect(listedTasks().map((task) => task.textContent)).toEqual(["Ring the vet about Biscuit", "Order seed potatoes"]);
});

test("tasks cleared in another tab are cleared here", () => {
  saveTasks([{ title: "Sort the recycling", tags: [] }]);
  render(<App />);

  window.localStorage.clear();
  fireEvent(window, new StorageEvent("storage", { key: null }));

  expect(screen.getByText("No tasks yet")).toBeDefined();
});

test("a change to another stored value leaves the list as it is", () => {
  render(<App />);
  addTask("Sort the recycling");

  window.localStorage.setItem(STORAGE_KEY, "[]");
  fireEvent(window, new StorageEvent("storage", { key: "another-app.settings" }));

  expect(listedTasks().map((task) => task.textContent)).toEqual(["Sort the recycling"]);
});

// What a browser does when it is set to block sites from saving data.
function blockStorage() {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Access is denied for this document.", "SecurityError");
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

test("with storage blocked the app opens with no tasks and still lists a task added", () => {
  blockStorage();
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeDefined();
  expect(screen.getByText("No tasks yet")).toBeDefined();

  addTask("Order seed potatoes");

  expect(listedTasks().map((task) => task.textContent)).toEqual(["Order seed potatoes"]);
});

test("a due date with a two-digit year shows that year, not one in the 1900s", () => {
  render(<App />);

  addTask("Renew the parking permit", "0027-03-14");

  const [task] = listedTasks();
  expect(within(task).getByText("14 March 27").getAttribute("datetime")).toBe("0027-03-14");
});

test.each(["14/03/2027", "2027-02-31", "next Tuesday", "275761-01-01"])(
  "a stored due date that is not a real day, %s, shows as stored and the page still opens",
  (dueDate) => {
    saveTasks([
      { title: "Sort the recycling", dueDate, tags: [] },
      { title: "Fix the shed door", dueDate: "2027-05-09", tags: [] },
    ]);
    render(<App />);

    expect(screen.getByRole("heading", { level: 1, name: "Ta-Da tasks" })).toBeDefined();
    const [recycling, shed] = listedTasks();
    expect(within(recycling).getByText(dueDate).getAttribute("datetime")).toBe(dueDate);
    expect(within(shed).getByText("9 May 2027")).toBeDefined();
  },
);

// Clicks Export tasks and gives back the tasks the saved file holds.
async function exportTasksFromApp(): Promise<unknown> {
  const files: Blob[] = [];
  vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
    files.push(file as Blob);
    return "blob:http://localhost/tasks";
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

  fireEvent.click(screen.getByRole("button", { name: "Export tasks" }));

  expect(click).toHaveBeenCalledTimes(1);
  expect(files).toHaveLength(1);
  return JSON.parse(await files[0].text());
}

test("exporting saves every task to a file, in list order, with its due date and tags", async () => {
  saveTasks([
    { title: "Sort the recycling", tags: [] },
    { title: "Fix the shed door", dueDate: "2027-05-09", tags: ["diy"] },
  ]);
  render(<App />);
  addTask("Return library books to Elmfield branch", "2027-03-14", "errands, books");

  expect(await exportTasksFromApp()).toEqual([
    { title: "Sort the recycling", tags: [] },
    { title: "Fix the shed door", dueDate: "2027-05-09", tags: ["diy"] },
    { title: "Return library books to Elmfield branch", dueDate: "2027-03-14", tags: ["errands", "books"] },
  ]);
});

test("exporting with no tasks saves a file with an empty list", async () => {
  render(<App />);

  expect(await exportTasksFromApp()).toEqual([]);
});

test("exporting includes a task another tab saved", async () => {
  render(<App />);
  addTask("Order seed potatoes");
  saveInAnotherTab([
    { title: "Order seed potatoes", tags: [] },
    { title: "Ring the vet about Biscuit", tags: ["pets"] },
  ]);

  expect(await exportTasksFromApp()).toEqual([
    { title: "Order seed potatoes", tags: [] },
    { title: "Ring the vet about Biscuit", tags: ["pets"] },
  ]);
});

test("with storage blocked, exporting saves the tasks added since the page opened", async () => {
  blockStorage();
  render(<App />);
  addTask("Order seed potatoes", "", "garden");
  addTask("Sort the recycling");

  expect(await exportTasksFromApp()).toEqual([
    { title: "Order seed potatoes", tags: ["garden"] },
    { title: "Sort the recycling", tags: [] },
  ]);
});
