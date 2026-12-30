import type { Metadata } from "next";
import { Suspense } from "react";
import { money } from "@/app/admin/format";
import { PeriodSelect } from "@/components/admin/controls";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { ReportTable } from "@/components/admin/report-table";
import { Empty, Figures, Note, Pager, Tabs, withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { reportsCopy } from "@/i18n/admin/reports";
import { fmt } from "@/i18n/format";
import { parsePeriod, periodParams } from "@/modules/admin/period";
import { isReport, readReport, REPORTS } from "@/modules/admin/reports";

export const metadata: Metadata = { title: "Reports · Admin", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/reports">) {
  return <Suspense fallback={<AdminSkeleton />}><Reports searchParams={searchParams} /></Suspense>;
}

async function Reports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  const { locale } = await requireAdmin("/admin/reports");
  const params = await searchParams;
  const copy = adminCopy[locale];
  const texts = reportsCopy[locale];
  const asked = String(params.report ?? "");
  const name = isReport(asked) ? asked : REPORTS[0];
  const period = parsePeriod(params, new Date());
  const range = { period: period.key, ...periodParams(period) }; // always named: the CSV file must cover what is on screen
  const report = await readReport(name, { ...range, page: params.page }, locale);
  const now = { ...periodParams(period), report: name === REPORTS[0] ? undefined : name };
  const href = (change: Record<string, string | number | undefined>) => withParams("/admin/reports", now, change);
  return (
    <AdminPage title={copy.nav.reports} actions={<PeriodSelect value={period.key} first={period.first} last={period.last} copy={copy.period} />}>
      <Tabs label={texts.report} items={REPORTS.map((r) => ({ href: href({ report: r === REPORTS[0] ? undefined : r }), label: texts.names[r], active: r === name }))} />
      {!report ? <Empty icon="reports" title={texts.offTitle}><p>{texts.offHint}</p></Empty> : (
        <>
          <Figures items={report.figures.map((f) => ({ label: f.label, value: f.money ? money(f.value) : f.value ?? "—", note: f.note }))} />
          {report.notes.map((note) => <Note key={note} tone="wait">{note}</Note>)}
          <div className="adm-heading">
            <h2>{texts.names[name]}</h2>
            {report.total > 0 && <a href={`/admin/export/${name}?${new URLSearchParams(range)}`} download className="adm-btn"><AdminIcon name="download" size={16} />{texts.download}</a>}
          </div>
          {report.total === 0 ? <Empty icon="reports" title={texts.empty}><p>{texts.emptyHint}</p></Empty> : (
            <>
              <ReportTable report={report} label={fmt(texts.preview, { report: texts.names[name] })} locale={locale} />
              <Pager total={report.total} page={report.page} pages={report.pages} href={(page) => href({ page })} copy={copy} />
            </>
          )}
        </>
      )}
    </AdminPage>
  );
}
