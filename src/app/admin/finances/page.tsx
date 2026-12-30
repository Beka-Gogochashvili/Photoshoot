import type { Metadata } from "next";
import { Suspense } from "react";
import { shortDay, spaceName } from "@/components/admin/booking-table";
import { Toolbar } from "@/components/admin/controls";
import { LinkedFilters } from "@/components/admin/finance-filters";
import { FinanceOverview, rangeText } from "@/components/admin/finance-overview";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { DataTable, Empty, Note, Pager, RecordLink, Status, Tabs, withParams } from "@/components/admin/ui";
import { isPast, money } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { listTransactions, type Transactions } from "@/modules/admin/finance";
import type { Params } from "@/modules/admin/finance-query";
import { dateOf, owed } from "@/modules/admin/ledger";
import { PAYMENT_STATUSES, PAYOUT_STATUSES } from "@/modules/admin/records";

const PATH = "/admin/finances";
export const metadata: Metadata = { title: "Finances · Admin", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/finances">) {
  return <Suspense fallback={<AdminSkeleton />}><Finances searchParams={searchParams} /></Suspense>;
}

async function Finances({ searchParams }: { searchParams: Promise<Params> }) {
  const { locale } = await requireAdmin(PATH);
  const search = await searchParams;
  const copy = adminCopy[locale];
  return (
    <AdminPage title={copy.nav.finances}>
      <FinanceOverview path={PATH} search={search} />
      <TransactionList search={search} locale={locale} />
    </AdminPage>
  );
}

async function TransactionList({ search, locale }: { search: Params; locale: Locale }) {
  const [copy, t] = [adminCopy[locale], financeCopy[locale]];
  const found = await listTransactions(search);
  if (!found) return null; // the section above says why
  const filtered = found.status || found.payout || found.q || found.partner || found.space || found.bar !== undefined;
  const link = (change: Record<string, string | number | undefined>) => withParams(PATH, search, change);
  return (
    <section aria-labelledby="transactions-title" className="adm-section">
      <div className="adm-heading">
        <h2 id="transactions-title">{copy.money.transactions}</h2>
        {found.total > 0 && <a href={withParams("/admin/export/transactions", search, {})} download className="adm-btn"><AdminIcon name="download" size={16} />{t.export}</a>}
      </div>
      <Tabs label={copy.col.payment} items={[{ href: link({ status: undefined }), label: copy.all, active: !found.status }, ...PAYMENT_STATUSES.map((s) => ({ href: link({ status: s }), label: copy.payment[s], active: found.status === s }))]} />
      <Toolbar copy={copy} fields={[{ name: "q", label: copy.search }, { name: "payout", label: t.payout, options: [{ value: "open", label: t.allOwed }, ...PAYOUT_STATUSES.map((s) => ({ value: s, label: copy.payout[s] }))] }]}>
        <LinkedFilters path={PATH} search={search} locale={locale} bar={found.bar === undefined || !found.range ? undefined : rangeText(found.range, locale)} />
      </Toolbar>
      {!found.range && <Note>{t.balanceNote}</Note>}
      {found.total ? <TransactionTable found={found} link={link} locale={locale} /> : filtered ? (
        <Empty icon="search" title={found.range || found.q || found.status || found.partner || found.space ? copy.noResults : t.nothingOwed}><p>{found.range ? t.noMatchHint : copy.noResultsHint}</p></Empty>
      ) : <Empty icon="finances" title={t.noTransactions}><p>{t.noTransactionsHint}</p></Empty>}
      <p className="adm-sub mt-4 max-w-[90ch]">{t.definitions}</p>
    </section>
  );
}

function TransactionTable({ found, link, locale }: { found: Transactions; link: (change: Record<string, string | number | undefined>) => string; locale: Locale }) {
  const [copy, t] = [adminCopy[locale], financeCopy[locale]];
  const { totals: sum } = found;
  const sort = (key: "date" | "amount") => ({ href: link({ sort: key, dir: found.sort === key && found.dir === "desc" ? "asc" : "desc" }), dir: found.sort === key ? found.dir : undefined });
  /** A share of received money. Nothing was received: "—". Received, but nobody recorded the share: that is said. */
  const share = (received: boolean, amount: number | null) => (received && amount === null ? <span className="adm-muted">{copy.unknown}</span> : money(amount));
  return (
    <>
      <DataTable
        label={copy.money.transactions}
        columns={[
          { label: copy.col.id }, { label: t.spacePartner }, { label: copy.col.date, sort: sort("date") }, { label: copy.col.amount, num: true, sort: sort("amount") },
          { label: copy.col.payment }, { label: copy.col.commission, num: true }, { label: copy.col.hostShare, num: true }, { label: copy.col.payout },
        ]}
        rows={found.rows.map(({ entry: e, booking: b }) => ({
          id: e.id,
          cells: [
            <span key="id" className="whitespace-nowrap">{b ? <RecordLink kind="booking" id={b.id}>{b.reference}</RecordLink> : "—"}<span title={e.id} className="adm-sub">…{e.id.slice(-8)}</span></span>,
            b ? <><RecordLink kind="space" id={b.space.id}>{spaceName(b.space, locale)}</RecordLink><span className="adm-sub"><RecordLink kind="partner" id={b.partner.id}>{b.partner.name}</RecordLink></span></> : "—",
            <span key="date" className="whitespace-nowrap">{shortDay(dateOf(e), locale)}</span>,
            <>{money(e.amount)}{e.refunded > 0 && <span className="adm-sub"><span className="sr-only">{copy.money.refunds}: </span>−{money(e.refunded)}</span>}</>,
            <Status key="payment" value={e.status} labels={copy.payment} />,
            share(e.paidAt !== null, e.commission),
            share(e.paidAt !== null, e.hostShare),
            <><Status value={e.payout} labels={copy.payout} />{owed(e) && e.payoutDueAt && isPast(e.payoutDueAt) && <span data-tone="bad" className="adm-sub text-(--tone)!">{fmt(t.overdueSince, { date: shortDay(e.payoutDueAt, locale) })}</span>}</>,
          ],
        }))}
      />
      <Pager total={found.total} page={found.page} pages={found.pages} href={(page) => link({ page })} copy={copy}>
        <p>
          {[...(found.range ? [`${copy.money.collected}: ${money(sum.collected)}`, `${copy.col.commission}: ${money(sum.commission)}`] : []), `${copy.col.hostShare}: ${money(sum.hostShare)}`, ...(sum.unknownShares ? [fmt(t.unknownShares, { count: sum.unknownShares })] : [])].join(" · ")}
        </p>
      </Pager>
    </>
  );
}
