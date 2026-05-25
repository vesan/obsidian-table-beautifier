import { describe, it, expect } from "vitest";
import { looksLikeTable } from "../detect";

describe("looksLikeTable", () => {
  it("detects Unicode box-drawing characters", () => {
    expect(looksLikeTable("│ a │ b │")).toBe(true);
    expect(looksLikeTable("┌──┬──┐")).toBe(true);
    expect(looksLikeTable("└──┴──┘")).toBe(true);
    expect(looksLikeTable("├──┼──┤")).toBe(true);
  });

  it("detects ASCII borders with dashes and equals", () => {
    expect(looksLikeTable("+----+----+")).toBe(true);
    expect(looksLikeTable("+====+====+")).toBe(true);
  });

  it("rejects plain prose", () => {
    expect(looksLikeTable("Just some regular text.")).toBe(false);
    expect(looksLikeTable("Two\nlines, no table.")).toBe(false);
  });

  it("rejects a plain Markdown table without box-drawing or +-+ borders", () => {
    const md = "| a | b |\n| - | - |\n| 1 | 2 |";
    expect(looksLikeTable(md)).toBe(false);
  });
});
