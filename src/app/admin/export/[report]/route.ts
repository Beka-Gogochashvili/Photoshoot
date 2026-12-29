import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { toLocalInput } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { reportsCopy } from "@/i18n/admin/reports";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { onlyAdmin } from "@/modules/admin/access";
import { toCsv, type CsvCell } from "@/modules/admin/csv";
import { dayOf } from "@/modules/admin/period";
import { FILE_ROWS, isPeriod, isReport, readReport, type ReportCell, type ReportColumn } from "@/modules/admin/reports";

const text = (body: string, status: number) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/** Amounts as lari ("450.5"), dates in Tbilisi time, statuses in words. */
function plain({ kind, words }: ReportColumn, cell: ReportCell): CsvCell {
  if (cell === null) return null;
  if (typeof cell === "object") return cell.text;
  if (typeof cell === "number") return kind === "money" ? cell / 100 : cell;
  if (kind === "date" && !Number.isNaN(Date.parse(cell))) return toLocalInput(cell).replace("T", " ");
  return words?.[cell] ?? cell;
}

/** A report as a CSV file, with the filters of the address. For admins only: anyone else gets a 404. */
export async function GET(request: NextRequest, { params }: RouteContext<"/admin/export/[report]">) {
  await onlyAdmin();
  const { report: name } = await params;
  if (!isReport(name)) notFound();
  const query = Object.fromEntries(request.nextUrl.searchParams);
  if (!isPeriod(query)) return text("Unknown period", 400);
  const { locale } = await getI18n();
  const report = await readReport(name, query, locale, { all: true });
  if (!report) return text(adminCopy[locale].notConnected, 404);
  const texts = reportsCopy[locale];
  const { columns, rows, foot, range, total } = report;
  const lines: CsvCell[][] = [
    columns.map((c) => (c.kind === "money" ? `${c.label} (₾)` : c.label)),
    ...[...rows, ...foot].map((row) => row.map((cell, i) => plain(columns[i], cell))),
    ...(total > rows.length ? [[fmt(texts.cut, { limit: FILE_ROWS, count: total })], ...(foot.length ? [[texts.cutTotal]] : [])] : []),
  ];
  const dates = range ? `${dayOf(range.from)}_${dayOf(new Date(range.to.getTime() - 1))}` : "all";
  return new Response(toCsv(lines), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="framespot-${name}-${dates}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
