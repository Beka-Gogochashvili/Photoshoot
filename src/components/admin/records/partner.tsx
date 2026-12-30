import Link from "next/link";
import { AdminAction } from "@/components/admin/action";
import { BookingTable } from "@/components/admin/booking-table";
import { DeleteRecord } from "@/components/admin/space-delete";
import { SpaceTable } from "@/components/admin/space-table";
import { Details, Figures, Heading, RecordLink, Status } from "@/components/admin/ui";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { listBookings } from "@/modules/admin/business";
import { getPartner, historyPer, lifetime, owed, spacesOfPartner } from "@/modules/admin/catalog";
import { deletePartner, setPartnerStatus } from "@/modules/admin/catalog-actions";
import type { OpenedRecord } from "@/modules/admin/open-record";

/** What the dialog shows for one partner. null: it doesn't exist. */
export async function PartnerRecord(id: string): Promise<OpenedRecord | null> {
  const [{ locale }, partner, spaces, history, latest] = await Promise.all([getI18n(), getPartner(id), spacesOfPartner(id), historyPer("hostId", [id]), listBookings({ hostId: id, limit: 5 })]);
  if (!partner) return null;
  const [copy, t] = [adminCopy[locale], catalogCopy[locale]];
  const { name } = partner;
  const { bookings, entries } = history(id);
  const sum = lifetime(entries);
  const about = !entries ? copy.notConnected : sum.unknown ? fmt(t.unknownShares, { count: sum.unknown }) : null;
  const details = [
    { label: t.field.contactName, value: partner.contactName },
    { label: copy.col.email, value: <a href={`mailto:${partner.email}`} className="adm-jump">{partner.email}</a> },
    { label: copy.col.phone, value: partner.phone && <a href={`tel:${partner.phone.replace(/[^\d+]/g, "")}`} className="adm-jump">{partner.phone}</a> },
    { label: t.linkedUser, value: partner.user ? <RecordLink kind="user" id={partner.user.id}>{partner.user.name}</RecordLink> : "—" },
    { label: t.field.legalName, value: partner.legalName },
    { label: t.field.businessType, value: partner.businessType && t.businessType[partner.businessType] },
    { label: t.field.taxId, value: partner.taxId },
    { label: t.commissionRate, value: partner.commissionRate !== undefined && `${Math.round(partner.commissionRate * 1000) / 10}%` },
    { label: t.bank, value: partner.bank },
    { label: t.field.notes, value: partner.notes && <span className="whitespace-pre-line">{partner.notes}</span> },
  ].filter((d) => d.value);
  return {
    title: name,
    body: (
      <>
        <div className="adm-profile">
          <Status value={partner.status} labels={copy.partner} />
          <div className="adm-tools">
            <Link href={`/admin/finances?partner=${id}`} className="adm-btn">{t.payments}</Link>
            <Link href={`/admin/partners/${id}/edit`} className="adm-btn">{copy.edit}</Link>
          </div>
        </div>
        <Details items={details} />
        <h3 className="adm-h3 mt-6!">{t.allTime}</h3>
        <Figures items={[
          { label: copy.money.collected, value: sum.volume },
          { label: copy.money.commission, value: sum.commission },
          { label: copy.money.outstanding, value: owed(entries) },
        ]} />
        {about && <p className="adm-muted mb-6 text-[0.8125rem]">{about}</p>}
        <Heading level={3} link={{ href: `/admin/spaces/new?partner=${id}`, label: t.addSpace, about: name }}>{copy.nav.spaces} · {spaces.length}</Heading>
        {spaces.length ? <SpaceTable rows={spaces} label={copy.nav.spaces} locale={locale} hidePartner /> : <p className="adm-muted">{t.noPartnerSpaces}</p>}
        <div className="adm-section">
          <Heading level={3} link={bookings ? { href: `/admin/bookings?partner=${id}`, label: t.viewAll, about: copy.nav.bookings } : undefined}>{copy.nav.bookings}{bookings !== null && ` · ${bookings}`}</Heading>
          {latest?.rows.length ? <BookingTable rows={latest.rows} label={copy.nav.bookings} locale={locale} hide="partner" /> : <p className="adm-muted">{latest ? t.noBookings : copy.notConnected}</p>}
        </div>
        <section id="record-status" tabIndex={-1} aria-labelledby="record-status-title" className="adm-section outline-none">
          <h3 id="record-status-title" className="adm-h3 mb-3">{t.changeStatus}</h3>
          <div className="adm-tools items-start">
            {(["active", "pending", "suspended", "archived"] as const).filter((status) => status !== partner.status).map((status) => (
              <AdminAction
                key={status}
                action={setPartnerStatus.bind(null, id, status)}
                label={t.toPartner[status]}
                about={name}
                question={status === "suspended" || status === "archived" ? fmt(t.askPartner[status], { name }) : undefined}
                cancel={copy.cancel}
                pendingLabel={t.working}
                done={t.statusChanged}
                errors={t.error}
                focus="record-status"
              />
            ))}
            {!spaces.length && !bookings && <DeleteRecord action={deletePartner.bind(null, id)} label={t.delete} about={name} question={fmt(t.deletePartner, { name })} cancel={copy.cancel} pendingLabel={t.working} done={t.deleted} errors={t.error} kind="danger" />}
          </div>
        </section>
      </>
    ),
  };
}
