import Link from "next/link";
import type { ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import { adminCopy } from "@/i18n/admin/common";
import { overviewCopy } from "@/i18n/admin/overview";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { operations } from "@/modules/admin/overview";
import { waitingPhotos } from "@/modules/admin/repository";

function Metric({ href, icon, label, value, note, mark, attention }: { href: string; icon: AdminIconName; label: string; value: number | null; note: string; mark?: ReactNode; attention?: boolean }) {
  return (
    <Link href={href} data-attention={attention || undefined} className="adm-metric">
      <span>{label}<AdminIcon name={icon} /></span>
      <span className="mb-auto! pb-[3px]"><strong>{value ?? "—"}</strong>{mark}</span>
      <small>{note}</small>
    </Link>
  );
}

/** How many bookings, users and spaces there are, and how many photos wait. */
export async function Operations() {
  const [{ locale, copy: site }, { bookings, roles, spaces }, photos] = await Promise.all([getI18n(), operations(), waitingPhotos()]);
  const copy = adminCopy[locale];
  const text = overviewCopy[locale];
  const role = (name: string | null, count: number) => text.roles[name ?? ""]?.[count === 1 ? 0 : 1] ?? name ?? site.admin.notSet;
  return (
    <div className="adm-ops">
      <div className="adm-band">
        <Metric
          href="/admin/bookings" icon="bookings" label={copy.nav.bookings} value={bookings && bookings.total}
          note={!bookings ? copy.notConnected : bookings.paid === null ? "" : fmt(text.paid, { count: bookings.paid })}
          mark={bookings && bookings.total > 0 && bookings.paid !== null && <span aria-hidden="true" className="adm-ratio"><i style={{ width: `${Math.min(1, bookings.paid / bookings.total) * 100}%` }} /></span>}
        />
        <Metric href="/admin/user" icon="users" label={copy.nav.user} value={roles.reduce((sum, r) => sum + r.count, 0)} note={roles.map((r) => `${r.count}\u00a0${role(r.role, r.count)}`).join(" · ")} />
        <Metric href="/admin/spaces" icon="spaces" label={copy.nav.spaces} value={spaces.total} note={fmt(text.published, { count: spaces.published })} />
      </div>
      <Metric
        attention href="/admin/moderation?tab=pending" icon="clock" label={copy.photo.pending} value={photos}
        note={photos ? text.reviewPhotos : text.noPhotos}
        mark={<span data-tone={photos ? undefined : "ok"} className="adm-spot"><AdminIcon name={photos ? "photo" : "check"} /></span>}
      />
    </div>
  );
}
