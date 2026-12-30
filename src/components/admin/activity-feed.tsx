import Link from "next/link";
import { formatDate, formatDayMonth, formatTime, money } from "@/app/admin/format";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import { Empty, RecordLink } from "@/components/admin/ui";
import { t } from "@/i18n/config";
import { adminCopy } from "@/i18n/admin/common";
import { overviewCopy } from "@/i18n/admin/overview";
import { fmt } from "@/i18n/format";
import { getI18n, type I18n } from "@/lib/locale";
import type { ActivityTarget } from "@/modules/admin/activity";
import { listActivity, type Activity } from "@/modules/admin/activity-log";
import { dayOf } from "@/modules/admin/period";

const ICONS: Record<ActivityTarget, AdminIconName> = { booking: "bookings", payment: "finances", space: "spaces", partner: "users", user: "person", photo: "shoot", dispute: "disputes", session: "sessions", account: "accounts", verification: "verification" };

/** The latest things that happened anywhere, newest first, each linked to its record. */
export async function ActivityFeed({ limit }: { limit: number }) {
  const [i18n, { items }] = await Promise.all([getI18n(), listActivity({ limit })]);
  const copy = overviewCopy[i18n.locale].activity;
  if (!items.length) return <Empty icon="clock" title={copy.empty}><p>{copy.emptyHint}</p></Empty>;
  const today = dayOf(new Date());
  return <ActivityList items={items} i18n={i18n} time={(iso) => (dayOf(new Date(iso)) === today ? formatTime(iso, i18n.locale) : formatDayMonth(iso, i18n.locale))} />;
}

/** What happened, in words. */
function sentence({ source, target, amount, log }: Activity, { locale, copy: site }: I18n) {
  const copy = overviewCopy[locale];
  if (source !== "log") return fmt(copy.activity[source], { amount: money(amount ?? null) });
  if (!log) return copy.target[target];
  const words = adminCopy[locale];
  const labels: Record<string, string> = log.action === "role" ? site.admin.values : target === "space" || target === "partner" || target === "photo" || target === "dispute" ? words[target] : {};
  const word = (value?: string) => (value ? labels[value] ?? value : "—");
  return fmt(copy.activity.log[log.action] ?? "{target}", { target: copy.target[target], from: word(log.from), to: word(log.to) });
}

export function ActivityList({ items, i18n, time }: { items: Activity[]; i18n: I18n; time: (iso: string) => string }) {
  return (
    <ul className="adm-feed">
      {items.map((item) => {
        const { source, id, at, target, name, reference, by, link } = item;
        const iso = new Date(at).toISOString();
        const body = (
          <>
            <span className="adm-thumb"><AdminIcon name={ICONS[target]} /></span>
            <span>
              {[reference, typeof name === "string" ? name : name && t(name, i18n.locale)].filter(Boolean).join(" · ") || "—"}
              <small>{sentence(item, i18n)}{by && ` · ${by}`}</small>
            </span>
            <time dateTime={iso} title={formatDate(iso, i18n.locale)}>{time(iso)}</time>
          </>
        );
        return (
          <li key={`${source}-${id}`}>
            {!link ? <div className="adm-event">{body}</div>
              : "record" in link ? <RecordLink kind={link.record} id={link.id} className="adm-event">{body}</RecordLink>
              : <Link href={link.href} className="adm-event">{body}</Link>}
          </li>
        );
      })}
    </ul>
  );
}
