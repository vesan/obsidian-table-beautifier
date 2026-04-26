import { Editor, Menu, Plugin } from "obsidian";
import { parseTable } from "./parser";
import { formatMarkdownTable } from "./formatter";

const TABLE_HINT = /[│┌┬┐├┼┤└┴┘─]/;

function looksLikeTable(text: string): boolean {
  return TABLE_HINT.test(text) || /\+[-=]+\+/.test(text);
}

function convertSelection(editor: Editor): void {
  const selection = editor.getSelection();
  if (!selection) return;

  const table = parseTable(selection);
  if (!table) return;

  editor.replaceSelection(formatMarkdownTable(table));
}

export default class TableBeautifierPlugin extends Plugin {
  async onload() {
    this.addCommand({
      id: "convert-table-to-markdown",
      name: "Convert table to Markdown",
      editorCheckCallback: (checking: boolean, editor: Editor) => {
        const selection = editor.getSelection();
        if (!selection || !looksLikeTable(selection)) return false;
        if (!checking) convertSelection(editor);
        return true;
      },
    });

    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu: Menu, editor: Editor) => {
        const selection = editor.getSelection();
        if (!selection || !looksLikeTable(selection)) return;

        menu.addItem((item) => {
          item
            .setTitle("Convert table to Markdown")
            .setIcon("table")
            .onClick(() => {
              convertSelection(editor);
            });
        });
      })
    );
  }
}
