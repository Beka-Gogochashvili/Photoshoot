import { formatDate, formatDayMonth, money } from "@/app/admin/format";
import { DataTable, RecordLink, Status } from "@/components/admin/ui";
import type { Locale } from "@/i18n/config";
import type { Report, ReportCell, ReportColumn } from "@/modules/admin/reports";

function show({ kind, words, link }: ReportColumn, cell: ReportCell, locale: Locale) {
  if (cell === null) return <span className="adm-muted">—</span>;
  if (typeof cell === "object") return link ? <RecordLink kind={link} id={cell.id}>{cell.text}</RecordLink> : cell.text;
  if (typeof cell === "number") return kind === "money" ? money(cell) : cell;
  if (kind === "date") return <time dateTime={cell} title={formatDate(cell, locale)}>{formatDayMonth(cell, locale, true)}</time>;
  return words ? <Status value={cell} labels={words} /> : cell;
}

/** The rows of a report with its total lines at the end. An empty cell of a total line has no total. */
export function ReportTable({ report: { columns, rows, foot }, label, locale }: { report: Report; label: string; locale: Locale }) {
  const shown = columns.flatMap((c, i) => (c.file ? [] : [{ ...c, i }]));
  return (
    <DataTable
      label={label}
      columns={shown.map((c) => ({ label: c.label, num: c.kind !== undefined || c.link === "booking" }))}
      rows={[
        ...rows.map((cells, i) => ({ id: String(i), cells: shown.map((c) => show(c, cells[c.i], locale)) })),
        ...foot.map((cells, i) => ({ id: `total-${i}`, cells: shown.map((c) => cells[c.i] !== null && <strong key={c.i}>{show(c, cells[c.i], locale)}</strong>) })),
      ]}
    />
  );
}
