import Link from "next/link";
import { money } from "@/app/admin/format";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import { Empty } from "@/components/admin/ui";
import { WaitingPhoto } from "@/components/admin/waiting-photo";
import { adminCopy } from "@/i18n/admin/common";
import { overviewCopy } from "@/i18n/admin/overview";
import { getI18n } from "@/lib/locale";
import { waiting } from "@/modules/admin/overview";
import { waitingPhotos } from "@/modules/admin/repository";

/** What an admin should look at now: the photo that has waited longest, then whatever else is waiting. */
export async function Attention() {
  const [{ locale }, photos, { spaces, disputes, payments, payouts }] = await Promise.all([getI18n(), waitingPhotos(), waiting()]);
  const copy = adminCopy[locale];
  const text = overviewCopy[locale];
  const all: { key: keyof typeof text.waiting; icon: AdminIconName; count: number; href: string; note?: string }[] = [
    { key: "spaces", icon: "spaces", count: spaces, href: "/admin/spaces?status=pending_review" },
    { key: "disputes", icon: "disputes", count: disputes, href: "/admin/disputes?status=open" },
    { key: "payments", icon: "finances", count: payments, href: "/admin/finances?status=failed", note: copy.period["30"] },
    { key: "payouts", icon: "clock", count: payouts.overdueCount, href: "/admin/finances?payout=open", note: money(payouts.overdue) },
  ];
  const others = all.filter((item) => item.count > 0);
  if (!photos && !others.length) return <Empty icon="check" title={text.calm}><p>{text.calmHint}</p></Empty>;
  return (
    <div className="grid gap-4">
      {photos > 0 && <WaitingPhoto />}
      {others.length > 0 && (
        <ul className="adm-feed">
          {others.map(({ key, icon, count, href, note }) => (
            <li key={key}>
              <Link href={href} className="adm-event">
                <span className="adm-thumb"><AdminIcon name={icon} /></span>
                <span>{text.waiting[key]}{note && <small>{note}</small>}</span>
                <strong className="ml-auto pr-1 font-medium">{count}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
