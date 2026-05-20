import { Editor, Menu, Plugin } from "obsidian";
import { convertSelection } from "./convert";

const TABLE_HINT = /[│┌┬┐├┼┤└┴┘─]/;

function looksLikeTable(text: string): boolean {
  return TABLE_HINT.test(text) || /\+[-=]+\+/.test(text);
}

export default class TableBeautifierPlugin extends Plugin {
  onload() {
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
