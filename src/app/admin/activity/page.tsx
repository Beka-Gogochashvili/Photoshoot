import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDayMonth, formatTime } from "@/app/admin/format";
import { ActivityList } from "@/components/admin/activity-feed";
import { Toolbar } from "@/components/admin/controls";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { Empty, withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { overviewCopy } from "@/i18n/admin/overview";
import { ACTIVITY_TARGETS, parseCursor } from "@/modules/admin/activity";
import { listActivity } from "@/modules/admin/activity-log";
import { dayOf, parsePeriod, PERIODS } from "@/modules/admin/period";

export const metadata: Metadata = { title: "Recent activity · Admin", robots: { index: false } };

const PATH = "/admin/activity";
const LIMIT = 30;
const SPANS = PERIODS.filter((key) => key !== "custom");

export default function Page({ searchParams }: PageProps<"/admin/activity">) {
  return <Suspense fallback={<AdminSkeleton />}><RecentActivity searchParams={searchParams} /></Suspense>;
}

async function RecentActivity({ searchParams }: Pick<PageProps<"/admin/activity">, "searchParams">) {
  const i18n = await requireAdmin(PATH);
  const { locale } = i18n;
  const copy = adminCopy[locale];
  const text = overviewCopy[locale];
  const params = await searchParams;
  const param = (key: string) => [params[key]].flat()[0]?.replaceAll("\0", "").trim().slice(0, 200) ?? "";
  const q = param("q");
  const target = ACTIVITY_TARGETS.find((key) => key === param("target"));
  const span = SPANS.find((key) => key === param("period"));
  const cursor = parseCursor(param("page")); // called `page` because the filters clear that when they change
  const now = new Date();
  const { items, next } = await listActivity({ q, target, range: span && parsePeriod({ period: span }, now), cursor, limit: LIMIT });

  const today = dayOf(now);
  const yesterday = dayOf(new Date(now.getTime() - 24 * 3_600_000));
  const days = [...Map.groupBy(items, (item) => dayOf(new Date(item.at)))];
  const used = q || target || span;
  const filters = { q, target, period: span };
  return (
    <AdminPage title={copy.nav.activity}>
      <Toolbar
        copy={copy}
        fields={[
          { name: "q", label: text.activity.search },
          { name: "target", label: text.activity.type, options: ACTIVITY_TARGETS.map((value) => ({ value, label: text.target[value] })) },
          { name: "period", label: text.activity.time, options: SPANS.map((value) => ({ value, label: copy.period[value] })) },
        ]}
      />
      {!items.length && (used || cursor ? <Empty icon="search" title={copy.noResults}><p>{copy.noResultsHint}</p></Empty> : <Empty icon="clock" title={text.activity.empty}><p>{text.activity.emptyHint}</p></Empty>)}
      {days.map(([day, list]) => (
        <section key={day} aria-labelledby={`day-${day}`} className="mb-6">
          <h2 id={`day-${day}`} className="adm-h3 mb-2!">{day === today ? copy.period.today : day === yesterday ? text.activity.yesterday : formatDayMonth(new Date(list[0].at), locale, true)}</h2>
          <ActivityList items={list} i18n={i18n} time={(iso) => formatTime(iso, locale)} />
        </section>
      ))}
      {(cursor || next) && (
        <div className="adm-pager">
          <nav aria-label={copy.pages} className="ml-auto">
            {cursor && <Link href={withParams(PATH, filters, {})} className="adm-btn">{text.activity.newest}</Link>}
            {next && <Link href={withParams(PATH, filters, { page: next })} className="adm-btn">{text.activity.older}</Link>}
          </nav>
        </div>
      )}
    </AdminPage>
  );
}
