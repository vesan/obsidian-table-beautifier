import { describe, it, expect } from "vitest";
import type { Editor, EditorPosition } from "obsidian";
import { convertSelection } from "../convert";

// Minimal in-memory Editor standing in for Obsidian's Editor. It implements
// only the methods convertSelection touches, backed by an array of lines.
class FakeEditor {
  private lines: string[];
  private from: EditorPosition;
  private to: EditorPosition;

  constructor(text: string, from: EditorPosition, to: EditorPosition) {
    this.lines = text.split("\n");
    this.from = from;
    this.to = to;
  }

  getValue(): string {
    return this.lines.join("\n");
  }

  getLine(line: number): string {
    return this.lines[line];
  }

  getCursor(which: "from" | "to"): EditorPosition {
    return which === "from" ? this.from : this.to;
  }

  setSelection(from: EditorPosition, to: EditorPosition): void {
    this.from = from;
    this.to = to;
  }

  getSelection(): string {
    const { from, to } = this;
    if (from.line === to.line) {
      return this.lines[from.line].slice(from.ch, to.ch);
    }
    const first = this.lines[from.line].slice(from.ch);
    const middle = this.lines.slice(from.line + 1, to.line);
    const last = this.lines[to.line].slice(0, to.ch);
    return [first, ...middle, last].join("\n");
  }

  replaceSelection(text: string): void {
    const { from, to } = this;
    const before = this.lines[from.line].slice(0, from.ch);
    const after = this.lines[to.line].slice(to.ch);
    const replaced = (before + text + after).split("\n");
    this.lines = [
      ...this.lines.slice(0, from.line),
      ...replaced,
      ...this.lines.slice(to.line + 1),
    ];
  }
}

describe("convertSelection", () => {
  it("inserts the Markdown table flush-left despite leftover indentation", () => {
    const doc =
      "  ┌──────┬──────┐\n" +
      "  │ A    │ B    │\n" +
      "  ├──────┼──────┤\n" +
      "  │ 1    │ 2    │\n" +
      "  └──────┴──────┘";
    // Selection starts at the box character, leaving the 2-space indent behind.
    const editor = new FakeEditor(doc, { line: 0, ch: 2 }, { line: 4, ch: 17 });

    convertSelection(editor as unknown as Editor);

    expect(editor.getValue()).toBe(
      "| A | B |\n" + "| - | - |\n" + "| 1 | 2 |"
    );
  });

  it("leaves the document untouched when the selection is not a table", () => {
    const doc = "just regular text\nover two lines";
    const editor = new FakeEditor(doc, { line: 0, ch: 0 }, { line: 1, ch: 14 });

    convertSelection(editor as unknown as Editor);

    expect(editor.getValue()).toBe(doc);
  });

  it("does nothing when the selection is empty", () => {
    const doc = "│ A │ B │\n│ 1 │ 2 │";
    const editor = new FakeEditor(doc, { line: 0, ch: 5 }, { line: 0, ch: 5 });

    convertSelection(editor as unknown as Editor);

    expect(editor.getValue()).toBe(doc);
  });

  it("trims the trailing line when the selection ends at column 0 of the next line", () => {
    // Mimics a triple-click drag: selection extends through "\n" onto a new line.
    const doc =
      "┌──────┬──────┐\n" +
      "│ A    │ B    │\n" +
      "├──────┼──────┤\n" +
      "│ 1    │ 2    │\n" +
      "└──────┴──────┘\n" +
      "after";
    const editor = new FakeEditor(doc, { line: 0, ch: 0 }, { line: 5, ch: 0 });

    convertSelection(editor as unknown as Editor);

    expect(editor.getValue()).toBe(
      "| A | B |\n" + "| - | - |\n" + "| 1 | 2 |\n" + "after"
    );
  });

  it("preserves text before and after a table embedded mid-document", () => {
    const doc =
      "before\n" +
      "┌──────┬──────┐\n" +
      "│ A    │ B    │\n" +
      "├──────┼──────┤\n" +
      "│ 1    │ 2    │\n" +
      "└──────┴──────┘\n" +
      "after";
    const editor = new FakeEditor(doc, { line: 1, ch: 0 }, { line: 5, ch: 15 });

    convertSelection(editor as unknown as Editor);

    expect(editor.getValue()).toBe(
      "before\n" + "| A | B |\n" + "| - | - |\n" + "| 1 | 2 |\n" + "after"
    );
  });
});
