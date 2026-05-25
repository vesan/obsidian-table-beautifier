const TABLE_HINT = /[│┌┬┐├┼┤└┴┘─]/;

// Quick heuristic gate used by main.ts before the more expensive parseTable.
// True for ASCII box-drawing tables and +---+ / +===+ ruled tables; false for
// plain prose and plain Markdown pipe tables (which need no conversion).
export function looksLikeTable(text: string): boolean {
  return TABLE_HINT.test(text) || /\+[-=]+\+/.test(text);
}
