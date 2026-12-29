import Link from "next/link";
import { PeriodSelect } from "@/components/admin/controls";
import { AdminIcon } from "@/components/admin/icon";
import { Note, toneOf, withParams } from "@/components/admin/ui";
import { formatDayMonth, formatTime, money } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { openPayouts, paymentsIn } from "@/modules/admin/business";
import { parseTransactionQuery, type Params } from "@/modules/admin/finance-query";
import { bars, dateOf, inside, outstanding, totals, type Range } from "@/modules/admin/ledger";
import { bucketsOf, periodParams } from "@/modules/admin/period";
import { PAYMENT_STATUSES } from "@/modules/admin/records";

const PATH = "/admin/finances";
const HOUR = 3_600_000;

/** "25 Dec – 29 Dec", one day alone, or hours of one day. The end of a range isn't part of it. */
export function rangeText({ from, to }: Range, locale: Locale) {
  if (to.getTime() - from.getTime() < 24 * HOUR) return `${formatTime(from.toISOString(), locale)} – ${formatTime(to.toISOString(), locale)}`;
  const [first, last] = [from, new Date(to.getTime() - 1)].map((d) => formatDayMonth(d, locale));
  return first === last ? first : `${first} – ${last}`;
}

/**
 * The finance section of the overview and the top of the finances page: every figure for one period. `path`: the page it is on.
 * Its links open the table with the period and nothing else, so the table always shows the payments behind the figure.
 */
export async function FinanceOverview({ path, search }: { path: "/admin" | "/admin/finances"; search: Params }) {
  const { locale } = await getI18n();
  const [copy, t] = [adminCopy[locale], financeCopy[locale]];
  const now = new Date();
  const { period, bar: selected, status, payout, range } = parseTransactionQuery(search, now);
  const inPage = path === PATH;
  const [entries, open] = await Promise.all([paymentsIn(period), openPayouts()]);
  const heading = (
    <>
      <div className="adm-heading">
        <h2 id="finance-title">{t.overview}</h2>
        <PeriodSelect value={period.key} first={period.first} last={period.last} copy={copy.period} />
      </div>
      {search.period === "custom" && period.key !== "custom" && <Note tone="wait" role="alert">{t.badDates}</Note>}
    </>
  );
  if (!entries || !open) {
    return (
      <section aria-labelledby="finance-title">
        {heading}
        <div className="adm-fin">
          <div className="adm-finhero">
            <div className="adm-finsum"><span>{copy.money.collected}</span><strong>—</strong><small>{copy.notConnected}</small></div>
            <p className="adm-muted self-center text-sm">{t.connectPayments}</p>
          </div>
          <div className="adm-finside">
            {[copy.money.commission, copy.money.outstanding].map((label) => <div key={label} className="adm-mini"><span>{label}</span><strong>—</strong></div>)}
          </div>
        </div>
      </section>
    );
  }
  const sum = totals(entries, period);
  const balance = outstanding(open, now);
  const parts = bars(entries, bucketsOf(period));
  const highest = Math.max(1, ...parts.map((p) => p.collected));
  const earlier = sum.refunded - totals(entries.filter((e) => inside(dateOf(e), period)), period).refunded;
  const href = (change: Record<string, string | number | undefined>) => withParams(PATH, periodParams(period), change);
  const periodText = period.key === "custom" ? rangeText(period, locale) : copy.period[period.key];
  return (
    <section aria-labelledby="finance-title">
      {heading}
      <div className="adm-fin">
        <div className="adm-finhero">
          <div className="adm-finsum">
            <span>{copy.money.collected}</span>
            <strong>{money(sum.collected)}</strong>
            <small>{sum.payments === 1 ? t.receivedOne : fmt(t.received, { count: sum.payments })} · {periodText}</small>
            {!inPage && <Link href={href({})} className="adm-btn">{t.allTransactions}</Link>}
          </div>
          <div className="adm-trend">
            <div aria-hidden="true"><span>{t.trend}</span><span>GEL</span></div>
            <ol aria-label={t.trend} className="adm-chart">
              {parts.map((p, i) => {
                const [when, amount] = [rangeText(p, locale), money(p.collected)];
                return (
                  <li key={i} className="adm-bar">
                    <Link href={href({ bar: i === selected ? undefined : i })} scroll={!inPage} aria-label={`${when}: ${amount}`} aria-current={i === selected || undefined} data-zero={!p.collected || undefined}>
                      <i style={{ "--h": `${(p.collected / highest) * 100}%` } as React.CSSProperties} />
                      <span aria-hidden="true" className="adm-tip">{when}<br />{amount}</span>
                    </Link>
                    <small aria-hidden="true">{parts.length > 7 && i % 2 ? "\u00a0" : p.to.getTime() - p.from.getTime() < 24 * HOUR ? formatTime(p.from.toISOString(), locale) : formatDayMonth(p.from, locale)}</small>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <div className="adm-finside">
          <div className="adm-mini">
            <span>{copy.money.commission}</span>
            <strong>{money(sum.payments && sum.unknownShares === sum.payments ? null : sum.commission)}</strong>
            <small>{sum.unknownShares ? fmt(t.unknownShares, { count: sum.unknownShares }) : t.afterRefunds}</small>
          </div>
          <Link href={href({ payout: "open" })} scroll={!inPage} aria-current={payout === "open" || undefined} data-tone={balance.due ? "wait" : undefined} className="adm-mini">
            <span>{copy.money.outstanding}</span>
            <strong>{money(balance.count && balance.unknown === balance.count ? null : balance.due)}</strong>
            <small>{fmt(t.balance, { count: balance.count })}</small>
            {balance.unknown > 0 && <small>{fmt(t.unknownShares, { count: balance.unknown })}</small>}
            {balance.overdueCount > 0 && <small data-tone="bad" className="text-(--tone)!">{fmt(t.overdue, { amount: money(balance.overdue) })}</small>}
          </Link>
        </div>
      </div>
      <div className="adm-strip">
        <span>{t.byStatus}</span>
        {PAYMENT_STATUSES.map((s) => (
          <Link key={s} href={href({ status: s })} scroll={!inPage} aria-current={(status === s && range !== null && selected === undefined) || undefined}>
            <span data-tone={toneOf(s)} className="adm-dot" />{copy.payment[s]} <strong>{sum.byStatus[s]}</strong>
          </Link>
        ))}
        <span>{t.refunded} <strong>{money(sum.refunded)}</strong>{earlier > 0 && <> <small>({fmt(t.earlierRefunds, { amount: money(earlier) })})</small></>}</span>
      </div>
      {sum.unreadable > 0 && <p className="adm-error flex items-center gap-2"><AdminIcon name="info" size={16} />{fmt(t.unreadable, { count: sum.unreadable })}</p>}
    </section>
  );
}
