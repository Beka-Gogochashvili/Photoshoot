import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DisputeDialog } from "@/components/admin/dispute-dialog";
import { DisputeForm } from "@/components/admin/dispute-form";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { DataTable, Details, Empty, Heading, Pager, RecordLink, Status, Tabs, withParams } from "@/components/admin/ui";
import { formatDate, formatDayMonth } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { peopleCopy } from "@/i18n/admin/people";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { getDispute, listDisputes, type DisputeView } from "@/modules/admin/disputes";
import { DISPUTE_STATUSES } from "@/modules/admin/records";
import type { Ref } from "@/modules/admin/business";

export const metadata: Metadata = { title: "Disputes · Admin", robots: { index: false } };

const PATH = "/admin/disputes";

export default function Page(props: PageProps<"/admin/disputes">) {
  return <Suspense fallback={<AdminSkeleton />}><Disputes {...props} /></Suspense>;
}

const who = (kind: "user" | "partner", ref: Ref | null) => (ref ? <RecordLink kind={kind} id={ref.id}>{ref.name}</RecordLink> : "—");
const bookingOf = ({ booking }: DisputeView) => (booking ? <RecordLink kind="booking" id={booking.id}>{booking.reference}</RecordLink> : "—");

/** `status`: the tab. `dispute`: the one that is open over the list. */
async function Disputes({ searchParams }: PageProps<"/admin/disputes">) {
  const { locale, copy: { admin } } = await requireAdmin(PATH);
  const [copy, texts] = [adminCopy[locale], peopleCopy[locale].disputes];
  const search = await searchParams;
  const status = DISPUTE_STATUSES.find((s) => s === search.status);
  const list = await listDisputes({ status, page: /^[1-9]\d{0,5}$/.test(String(search.page)) ? Number(search.page) : 1 });
  if (!list) return <AdminPage title={copy.nav.disputes}><Empty icon="disputes" title={copy.notConnected}><p>{texts.notConnected}</p></Empty></AdminPage>;

  const opened = typeof search.dispute === "string" ? await getDispute(search.dispute) : null;
  const page = list.page > 1 ? list.page : undefined;
  const now = { status };
  return (
    <AdminPage title={copy.nav.disputes}>
      <Tabs label={copy.col.status} items={[
        { href: PATH, label: copy.all, count: list.all, active: !status },
        ...DISPUTE_STATUSES.map((s) => ({ href: withParams(PATH, now, { status: s }), label: copy.dispute[s], count: list.counts[s], active: s === status })),
      ]} />
      {list.rows.length > 0 ? (
        <DataTable
          label={copy.nav.disputes}
          columns={[{ label: texts.booking }, { label: copy.col.customer }, { label: copy.col.partner }, { label: admin.fields.reason }, { label: copy.col.status }, { label: copy.col.actions, end: true }]}
          rows={list.rows.map((d) => ({
            id: d.id,
            cells: [
              <span key="booking">{bookingOf(d)}<span className="adm-sub whitespace-nowrap">{formatDayMonth(d.createdAt, locale, true)}</span></span>,
              who("user", d.customer),
              who("partner", d.partner),
              <span key="reason" title={d.reason} className="block truncate min-[1001px]:max-w-24 xl:max-w-64">{d.reason}</span>,
              <Status key="status" value={d.status} labels={copy.dispute} />,
              <Link key="open" href={withParams(PATH, now, { page, dispute: d.id })} scroll={false} aria-label={`${texts.open}: ${d.booking?.reference ?? d.reason}`} className="adm-btn">{texts.open}</Link>,
            ],
          }))}
        />
      ) : <Empty icon="disputes" title={texts.none}><p>{texts.noneHint}</p></Empty>}
      <Pager total={list.total} page={list.page} pages={list.pages} href={(to) => withParams(PATH, now, { page: to > 1 ? to : undefined })} copy={copy} />
      {opened && (
        <DisputeDialog key={opened.id} title={fmt(texts.title, { name: opened.booking?.reference ?? "" }).trim()} close={copy.close} back={withParams(PATH, now, { page })}>
          <Dispute dispute={opened} locale={locale} reason={admin.fields.reason} />
        </DisputeDialog>
      )}
    </AdminPage>
  );
}

function Dispute({ dispute: d, locale, reason }: { dispute: DisputeView; locale: Locale; reason: string }) {
  const [copy, texts] = [adminCopy[locale], peopleCopy[locale].disputes];
  const space = d.booking?.space;
  return (
    <>
      <Details items={[
        { label: copy.col.status, value: <Status value={d.status} labels={copy.dispute} /> },
        { label: texts.booking, value: <>{bookingOf(d)}{space && ` · ${space[locale]}`}</> },
        { label: copy.col.customer, value: who("user", d.customer) },
        { label: copy.col.partner, value: who("partner", d.partner) },
        { label: texts.openedBy, value: who("user", d.openedBy) },
        { label: copy.col.created, value: formatDate(d.createdAt, locale) },
      ]} />
      <Heading level={3}>{reason}</Heading>
      <p className="mb-6 whitespace-pre-line wrap-anywhere">{d.reason}</p>
      <Heading level={3}>{texts.history}</Heading>
      {d.history.length > 0 ? (
        <div className="mb-6"><ol className="adm-feed">
          {d.history.map((h) => (
            <li key={h.at} className="adm-event">
              <span className="adm-thumb"><AdminIcon name={h.to ? "disputes" : "edit"} /></span>
              <span>{h.by}{h.from && h.to && `: ${copy.dispute[h.from]} → ${copy.dispute[h.to]}`}{h.note && <small className="whitespace-pre-line">{h.note}</small>}</span>
              <time dateTime={h.at}>{formatDate(h.at, locale)}</time>
            </li>
          ))}
        </ol></div>
      ) : <p className="adm-muted mb-6">{texts.noHistory}</p>}
      <DisputeForm id={d.id} status={d.status} locale={locale} />
    </>
  );
}
