export interface ParsedTable {
  headers: string[];
  rows: string[][];
}

const BORDER_LINE = /^[\s┌┬┐├┼┤└┴┘─╔╦╗╠╬╣╚╩╝═+\-=|]+$/;

function isDataRow(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length === 0) return false;

  const startsWithDelimiter = trimmed.startsWith("│") || trimmed.startsWith("|");
  const endsWithDelimiter = trimmed.endsWith("│") || trimmed.endsWith("|");

  if (!startsWithDelimiter || !endsWithDelimiter) return false;

  // Exclude border lines that use | as corners (like +---+---+ but with |---|---|)
  if (BORDER_LINE.test(trimmed)) return false;

  return true;
}

function splitCells(line: string): string[] {
  const trimmed = line.trim();

  // Unicode │ (U+2502) and ASCII | are different bytes — split on the right one
  const delimiter = trimmed.includes("│") ? "│" : "|";

  const parts = trimmed.split(delimiter);

  // Drop first and last empty segments (from leading/trailing delimiters)
  const cells = parts.slice(1, -1);

  return cells.map((cell) => cell.trim());
}

export function parseTable(text: string): ParsedTable | null {
  const lines = text.split("\n");

  const dataRows = lines.filter(isDataRow);

  if (dataRows.length < 2) return null;

  const allCells = dataRows.map(splitCells);

  const columnCount = allCells[0].length;
  if (columnCount === 0) return null;

  // Validate consistent column count
  const consistentRows = allCells.filter((row) => row.length === columnCount);
  if (consistentRows.length < 2) return null;

  return {
    headers: consistentRows[0],
    rows: consistentRows.slice(1),
  };
}
