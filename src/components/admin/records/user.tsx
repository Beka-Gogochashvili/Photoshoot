import Link from "next/link";
import { BookingTable } from "@/components/admin/booking-table";
import { Avatar, Details, Figures, Heading, RecordLink } from "@/components/admin/ui";
import { formatDate, tableHref } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { peopleCopy } from "@/i18n/admin/people";
import { getI18n } from "@/lib/locale";
import { listBookings } from "@/modules/admin/business";
import type { OpenedRecord } from "@/modules/admin/open-record";
import { partnersOf } from "@/modules/admin/people";
import { getRow, recordsOfUser } from "@/modules/admin/repository";

/** What the dialog shows for one user. null: it doesn't exist. */
export async function UserRecord(id: string): Promise<OpenedRecord | null> {
  const [user, partners, theirs, booked, { locale, copy: { admin: copy } }] = await Promise.all([getRow("user", id), partnersOf([id]), recordsOfUser(id), listBookings({ guestId: id, limit: 5 }), getI18n()]);
  if (!user) return null;
  const [shared, texts] = [adminCopy[locale], peopleCopy[locale]];
  const name = String(user.name || user.email);
  const partner = partners.get(id);
  const verified = user.emailVerified === true;
  const bookings = `/admin/bookings?customer=${id}`;
  const count = (n: number, href: string) => (n ? <Link href={href} className="adm-jump">{n.toLocaleString(locale)}</Link> : 0);
  return {
    title: name,
    body: (
      <>
        <div className="adm-profile">
          <Avatar name={name} image={typeof user.image === "string" ? user.image : null} size={44} />
          <span className="break-all">{user.email}</span>
          <span className="adm-status" data-tone={verified ? "ok" : undefined}>{verified ? texts.verified : texts.unverified}</span>
          <div className="adm-tools">
            <Link href={`/admin/user/${id}`} className="adm-btn">{texts.fullRecord}</Link>
            <Link href={`/admin/user/${id}/edit`} className="adm-btn" data-kind="main">{shared.edit}</Link>
          </div>
        </div>
        <Details items={[
          { label: copy.fields.role, value: (copy.values as Record<string, string>)[String(user.role)] ?? "—" },
          { label: texts.registered, value: user.createdAt ? formatDate(String(user.createdAt), locale) : "—" },
          { label: shared.col.partner, value: partner ? <RecordLink kind="partner" id={partner.id}>{partner.name}</RecordLink> : "—" },
        ]} />
        <Figures items={[
          { label: shared.nav.bookings, value: booked ? count(booked.total, bookings) : "—", note: booked ? undefined : shared.notConnected },
          ...theirs.map(({ name: other, count: n }) => ({ label: shared.nav[other], value: count(n, tableHref(other, { filters: { userId: id } })) })),
        ]} />
        <Heading level={3} link={booked?.total ? { href: bookings, label: texts.allBookings, about: name } : undefined}>{texts.latestBookings}</Heading>
        {booked?.rows.length ? <BookingTable rows={booked.rows} label={texts.latestBookings} locale={locale} hide="customer" /> : <p className="adm-muted">{booked ? texts.noBookings : shared.notConnected}</p>}
      </>
    ),
  };
}
