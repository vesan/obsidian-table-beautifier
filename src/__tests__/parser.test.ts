import { describe, it, expect } from "vitest";
import { parseTable } from "../parser";

describe("parseTable", () => {
  it("parses a Unicode box-drawing table", () => {
    const input = `  ┌─────────────────────────────┬────────────────────────────────────────────────────┐
  │           AD Group          │                    Access Level                    │
  ├─────────────────────────────┼────────────────────────────────────────────────────┤
  │ GroupAdministrator          │ Full admin                                         │
  ├─────────────────────────────┼────────────────────────────────────────────────────┤
  │ SuperAdministration         │ Full admin                                         │
  └─────────────────────────────┴────────────────────────────────────────────────────┘`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["AD Group", "Access Level"]);
    expect(result!.rows).toEqual([
      ["GroupAdministrator", "Full admin"],
      ["SuperAdministration", "Full admin"],
    ]);
  });

  it("parses an ASCII +/-/| table", () => {
    const input = `+----------+--------+
| Name     | Age    |
+----------+--------+
| Alice    | 30     |
| Bob      | 25     |
+----------+--------+`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Name", "Age"]);
    expect(result!.rows).toEqual([
      ["Alice", "30"],
      ["Bob", "25"],
    ]);
  });

  it("handles leading whitespace on every line", () => {
    const input = `    │ Col A │ Col B │
    │ val1  │ val2  │`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Col A", "Col B"]);
    expect(result!.rows).toEqual([["val1", "val2"]]);
  });

  it("preserves empty cells", () => {
    const input = `│ Header │ Other │
│        │ data  │
│ stuff  │       │`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.rows[0]).toEqual(["", "data"]);
    expect(result!.rows[1]).toEqual(["stuff", ""]);
  });

  it("returns null for non-table input", () => {
    const input = "This is just regular text\nwith multiple lines.";
    expect(parseTable(input)).toBeNull();
  });

  it("returns null for a single row (header only)", () => {
    const input = `│ Header │ Other │`;
    expect(parseTable(input)).toBeNull();
  });

  it("parses a table with double-line box chars", () => {
    const input = `╔══════════╦═══════╗
║ Name     ║ Age   ║
╠══════════╬═══════╣
║ Charlie  ║ 40    ║
╚══════════╩═══════╝`;

    // Double-line vertical delimiter ║ should also work
    // The parser splits on │ or | — we need to check if ║ is handled
    // For now, this tests the border detection at least
    const result = parseTable(input);

    // ║ is not handled as a delimiter yet, so this returns null
    // This documents current behavior
    expect(result).toBeNull();
  });

  it("merges multiline cells into one logical row per separator", () => {
    const input = `┌────────────┬─────────────────────────┐
│  Surface   │ Before (Apr 15 – this   │
│            │           PR)           │
├────────────┼─────────────────────────┤
│ Main list  │ ✅ Yes                  │
├────────────┼─────────────────────────┤
│ Per-tmpl   │ ✅ Yes (the visible     │
│            │ bug)                    │
└────────────┴─────────────────────────┘`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Surface", "Before (Apr 15 – this PR)"]);
    expect(result!.rows).toEqual([
      ["Main list", "✅ Yes"],
      ["Per-tmpl", "✅ Yes (the visible bug)"],
    ]);
  });

  it("merges a row whose first physical line is empty in some columns", () => {
    const input = `┌────────────┬─────────────┐
│  Surface   │ Net change  │
├────────────┼─────────────┤
│ Main list  │ unchanged   │
├────────────┼─────────────┤
│            │ fixed via   │
│ Muokkaa    │ privileges  │
│            │ demotion    │
└────────────┴─────────────┘`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Surface", "Net change"]);
    expect(result!.rows).toEqual([
      ["Main list", "unchanged"],
      ["Muokkaa", "fixed via privileges demotion"],
    ]);
  });

  it("parses an ASCII table with = borders", () => {
    const input = `+======+======+
| Name | Age  |
+======+======+
| Eve  | 22   |
+======+======+`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Name", "Age"]);
    expect(result!.rows).toEqual([["Eve", "22"]]);
  });

  it("parses an existing Markdown pipe table", () => {
    const input = `| Name | Age |
| ---- | --- |
| Dana | 31  |
| Erik | 28  |`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Name", "Age"]);
    expect(result!.rows).toEqual([
      ["Dana", "31"],
      ["Erik", "28"],
    ]);
  });

  it("drops rows whose column count differs from the header", () => {
    const input = `│ A │ B │
│ 1 │ 2 │
│ x │ y │ z │
│ 3 │ 4 │`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["A", "B"]);
    expect(result!.rows).toEqual([
      ["1", "2"],
      ["3", "4"],
    ]);
  });

  it("handles mixed │ and | delimiters across lines", () => {
    const input = `│ A │ B │
| 1 | 2 |`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["A", "B"]);
    expect(result!.rows).toEqual([["1", "2"]]);
  });

  it("tolerates blank lines between data rows when no border is present", () => {
    const input = `│ A │ B │

│ 1 │ 2 │`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["A", "B"]);
    expect(result!.rows).toEqual([["1", "2"]]);
  });

  it("handles a three-column table", () => {
    const input = `┌──────┬──────┬──────┐
│ A    │ B    │ C    │
├──────┼──────┼──────┤
│ 1    │ 2    │ 3    │
│ 4    │ 5    │ 6    │
└──────┴──────┴──────┘`;

    const result = parseTable(input);

    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["A", "B", "C"]);
    expect(result!.rows).toEqual([
      ["1", "2", "3"],
      ["4", "5", "6"],
    ]);
  });
});
