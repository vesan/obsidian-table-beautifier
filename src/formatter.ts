import { ParsedTable } from "./parser";

export function looksLikeIdentifier(value: string): boolean {
  if (value.includes(" ") || value.length === 0) return false;

  // PascalCase or camelCase with multiple uppercase letters
  const uppercaseCount = (value.match(/[A-Z]/g) || []).length;
  if (uppercaseCount >= 2) return true;

  // Contains dots, underscores, or colons (namespace separators, snake_case)
  if (/[._:]/.test(value)) return true;

  return false;
}

function wrapIdentifiers(table: ParsedTable): { headers: string[]; rows: string[][] } {
  return {
    headers: table.headers,
    rows: table.rows.map((row) =>
      row.map((cell) => (looksLikeIdentifier(cell) ? `\`${cell}\`` : cell))
    ),
  };
}

export function formatMarkdownTable(table: ParsedTable): string {
  const wrapped = wrapIdentifiers(table);

  // Calculate column widths
  const columnWidths = wrapped.headers.map((header, colIndex) => {
    const cellWidths = wrapped.rows.map((row) => row[colIndex]?.length ?? 0);
    return Math.max(header.length, ...cellWidths);
  });

  const padCell = (value: string, width: number) => value.padEnd(width);

  // Header row
  const headerRow =
    "| " +
    wrapped.headers.map((h, i) => padCell(h, columnWidths[i])).join(" | ") +
    " |";

  // Separator row
  const separatorRow =
    "| " + columnWidths.map((w) => "-".repeat(w)).join(" | ") + " |";

  // Data rows
  const dataRows = wrapped.rows.map(
    (row) =>
      "| " +
      row.map((cell, i) => padCell(cell, columnWidths[i])).join(" | ") +
      " |"
  );

  return [headerRow, separatorRow, ...dataRows].join("\n");
}
