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
