import type { Editor } from "obsidian";
import { parseTable } from "./parser";
import { formatMarkdownTable } from "./formatter";

export function convertSelection(editor: Editor): void {
  const selection = editor.getSelection();
  if (!selection) return;

  const table = parseTable(selection);
  if (!table) return;

  // Expand the selection to whole lines so any leftover indentation — before
  // the table on the first line, or on a partially selected last line — is
  // replaced too. Otherwise the Markdown table is inserted indented.
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const lastLine = to.ch === 0 && to.line > from.line ? to.line - 1 : to.line;
  editor.setSelection(
    { line: from.line, ch: 0 },
    { line: lastLine, ch: editor.getLine(lastLine).length }
  );

  editor.replaceSelection(formatMarkdownTable(table));
}
