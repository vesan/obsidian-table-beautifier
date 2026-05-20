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

function isBorderLine(line: string): boolean {
  const trimmed = line.trim();
  return trimmed.length > 0 && BORDER_LINE.test(trimmed);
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

// A logical row may be word-wrapped across several physical lines. Merge them
// column by column, joining the non-empty fragments with a single space.
function mergeGroup(group: string[]): string[] {
  const lineCells = group.map(splitCells);
  const columnCount = Math.max(...lineCells.map((cells) => cells.length));

  const merged: string[] = [];
  for (let col = 0; col < columnCount; col++) {
    const fragments = lineCells
      .map((cells) => cells[col] ?? "")
      .filter((fragment) => fragment.length > 0);
    merged.push(fragments.join(" "));
  }
  return merged;
}

// Split physical data lines into groups separated by border lines. Each group
// is the physical lines belonging to one logical row.
function groupDataLines(lines: string[]): { groups: string[][]; hasBorder: boolean } {
  const groups: string[][] = [];
  let current: string[] = [];
  let hasBorder = false;

  const flush = () => {
    if (current.length > 0) {
      groups.push(current);
      current = [];
    }
  };

  for (const line of lines) {
    if (isDataRow(line)) {
      current.push(line);
    } else if (isBorderLine(line)) {
      hasBorder = true;
      flush();
    } else {
      flush();
    }
  }
  flush();

  return { groups, hasBorder };
}

export function parseTable(text: string): ParsedTable | null {
  const lines = text.split("\n");
  const { groups, hasBorder } = groupDataLines(lines);

  // Turn groups into logical rows (one string[] per row).
  let logicalRows: string[][];

  if (!hasBorder) {
    // No borders to delimit rows — each physical data line is its own row.
    const dataLines = groups.flat();
    logicalRows = dataLines.map((line) => splitCells(line));
  } else {
    let rowGroups = groups;

    // Borders present but only one data group (header group + one data group):
    // the table has no per-row separators, so each physical line is a row.
    if (rowGroups.length === 2 && rowGroups[1].length > 1) {
      rowGroups = [rowGroups[0], ...rowGroups[1].map((line) => [line])];
    }

    logicalRows = rowGroups.map(mergeGroup);
  }

  if (logicalRows.length < 2) return null;

  const columnCount = logicalRows[0].length;
  if (columnCount === 0) return null;

  // Validate consistent column count
  const consistentRows = logicalRows.filter((row) => row.length === columnCount);
  if (consistentRows.length < 2) return null;

  return {
    headers: consistentRows[0],
    rows: consistentRows.slice(1),
  };
}
