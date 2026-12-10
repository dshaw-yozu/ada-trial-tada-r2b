import { describe, expect, test } from "vitest";
import { createTask, formatDueDate, parseTags } from "../../src/tasks";

describe("parseTags", () => {
  test("splits tags at commas and trims each", () => {
    expect(parseTags(" travel,packing , camping ")).toEqual(["travel", "packing", "camping"]);
  });

  test("drops empty entries", () => {
    expect(parseTags("garden,, ,spring,")).toEqual(["garden", "spring"]);
  });

  test("gives no tags for an empty or blank input", () => {
    expect(parseTags("")).toEqual([]);
    expect(parseTags("   ")).toEqual([]);
  });

  test("keeps a tag given twice, as it was given", () => {
    expect(parseTags("garden, garden")).toEqual(["garden", "garden"]);
  });
});

describe("createTask", () => {
  test("makes a task with a title, a due date and tags", () => {
    expect(createTask("Return library books", "2027-03-14", "errands, books")).toEqual({
      title: "Return library books",
      dueDate: "2027-03-14",
      tags: ["errands", "books"],
    });
  });

  test("makes a task with only a title, with no due date and no tags", () => {
    expect(createTask("Call the plumber", "", "")).toEqual({ title: "Call the plumber", tags: [] });
  });

  test("trims the title", () => {
    expect(createTask("  Sort the recycling  ", "", "")?.title).toBe("Sort the recycling");
  });

  test("refuses a blank title", () => {
    expect(createTask("", "2027-03-14", "errands")).toBeNull();
    expect(createTask("   ", "", "")).toBeNull();
  });
});

describe("formatDueDate", () => {
  test("shows the day, the month's name and the year", () => {
    expect(formatDueDate("2027-03-14")).toBe("14 March 2027");
  });

  test("shows the first day of a year as that day, not the day before", () => {
    expect(formatDueDate("2027-01-01")).toBe("1 January 2027");
  });

  test.each([
    ["0027-03-14", "14 March 27"],
    ["0099-12-31", "31 December 99"],
    ["0001-01-01", "1 January 1"],
  ])("shows a year below 100 as the year it is, so %s shows as %s", (dueDate, shown) => {
    expect(formatDueDate(dueDate)).toBe(shown);
  });
});
