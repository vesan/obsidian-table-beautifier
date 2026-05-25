import { describe, it, expect } from "vitest";
import { formatMarkdownTable, looksLikeIdentifier } from "../formatter";
import { ParsedTable } from "../parser";

describe("looksLikeIdentifier", () => {
  it("detects PascalCase identifiers", () => {
    expect(looksLikeIdentifier("HTTPClient")).toBe(true);
    expect(looksLikeIdentifier("MyClass")).toBe(true);
  });

  it("detects snake_case identifiers", () => {
    expect(looksLikeIdentifier("my_variable")).toBe(true);
    expect(looksLikeIdentifier("HTTP_Client")).toBe(true);
  });

  it("detects dot notation", () => {
    expect(looksLikeIdentifier("com.example.Class")).toBe(true);
  });

  it("rejects multi-word text", () => {
    expect(looksLikeIdentifier("Full admin")).toBe(false);
    expect(looksLikeIdentifier("HTTP project manager")).toBe(false);
  });

  it("rejects empty strings", () => {
    expect(looksLikeIdentifier("")).toBe(false);
  });

  it("rejects single lowercase words without special chars", () => {
    expect(looksLikeIdentifier("admin")).toBe(false);
    expect(looksLikeIdentifier("hello")).toBe(false);
  });

  it("detects colon-separated identifiers", () => {
    expect(looksLikeIdentifier("Foo:Bar")).toBe(true);
    expect(looksLikeIdentifier("namespace:type")).toBe(true);
  });
});

describe("formatMarkdownTable", () => {
  it("produces a properly formatted Markdown table", () => {
    const table: ParsedTable = {
      headers: ["Name", "Role"],
      rows: [
        ["Alice", "Engineer"],
        ["Bob", "Designer"],
      ],
    };

    const result = formatMarkdownTable(table);

    expect(result).toBe(
      "| Name  | Role     |\n" +
        "| ----- | -------- |\n" +
        "| Alice | Engineer |\n" +
        "| Bob   | Designer |"
    );
  });

  it("wraps identifier values in backticks", () => {
    const table: ParsedTable = {
      headers: ["Class", "Access Level"],
      rows: [
        ["GroupAdministrator", "Full admin"],
        ["SuperAdministration", "Full admin"],
      ],
    };

    const result = formatMarkdownTable(table);
    const lines = result.split("\n");

    expect(lines[2]).toContain("`GroupAdministrator`");
    expect(lines[2]).not.toContain("``");
    expect(lines[3]).toContain("`SuperAdministration`");
  });

  it("accounts for backtick width in column alignment", () => {
    const table: ParsedTable = {
      headers: ["ID", "Value"],
      rows: [
        ["MyClass", "short"],
        ["x", "longer value"],
      ],
    };

    const result = formatMarkdownTable(table);
    const lines = result.split("\n");

    // `MyClass` (9 chars with backticks) should set the column width
    // "x" (1 char, no backticks) should be padded to 9
    expect(lines[2]).toContain("`MyClass`");
    expect(lines[3]).toContain("x        ");
  });

  it("does not backtick a merged multiline cell containing spaces", () => {
    const table: ParsedTable = {
      headers: ["Surface", "Net change"],
      rows: [["Per-template list", "fixed via ShowableScope"]],
    };

    const result = formatMarkdownTable(table);

    expect(result).not.toContain("`fixed via ShowableScope`");
    expect(result).toContain("fixed via ShowableScope");
  });

  it("does not wrap header values in backticks even when they look like identifiers", () => {
    const table: ParsedTable = {
      headers: ["MyClass", "Note"],
      rows: [["plain", "text"]],
    };

    const result = formatMarkdownTable(table);
    const headerLine = result.split("\n")[0];

    expect(headerLine).toContain("MyClass");
    expect(headerLine).not.toContain("`MyClass`");
  });

  it("formats a single-row table", () => {
    const table: ParsedTable = {
      headers: ["A", "B"],
      rows: [["1", "2"]],
    };

    expect(formatMarkdownTable(table)).toBe(
      "| A | B |\n| - | - |\n| 1 | 2 |"
    );
  });

  it("handles empty cells", () => {
    const table: ParsedTable = {
      headers: ["A", "B"],
      rows: [
        ["", "data"],
        ["stuff", ""],
      ],
    };

    const result = formatMarkdownTable(table);

    expect(result).toContain("|       | data |");
    expect(result).toContain("| stuff |      |");
  });
});
