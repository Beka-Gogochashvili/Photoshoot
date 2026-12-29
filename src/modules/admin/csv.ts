/** CSV text for Excel and Google Sheets. Pure, so the tests can run it. */
export type CsvCell = string | number | null;

/** A text that starts like a formula would be run by the spreadsheet: names and titles are typed by strangers. Numbers are ours and stay numbers. */
const safe = (text: string) => (/^[=+\-@\t\r\n]/.test(text) ? `'${text}` : text);

function cell(value: CsvCell) {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const text = safe(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Starts with a byte order mark: without one Excel doesn't read the file as UTF-8, and Georgian turns into signs. */
export const toCsv = (rows: readonly (readonly CsvCell[])[]) => `\ufeff${rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("")}`;
