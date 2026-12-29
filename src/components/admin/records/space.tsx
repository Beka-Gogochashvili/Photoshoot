import Image from "next/image";
import Link from "next/link";
import { money } from "@/app/admin/format";
import { AdminAction } from "@/components/admin/action";
import { BookingTable, spaceName } from "@/components/admin/booking-table";
import { AdminIcon } from "@/components/admin/icon";
import { DeleteRecord } from "@/components/admin/space-delete";
import { publicPage } from "@/components/admin/space-table";
import { Figures, Heading, RecordLink, Status } from "@/components/admin/ui";
import { catalogCopy } from "@/i18n/admin/catalog";
import { adminCopy } from "@/i18n/admin/common";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { deleteRow } from "@/modules/admin/actions";
import { listBookings } from "@/modules/admin/business";
import { getSpaceView, historyPer, lifetime } from "@/modules/admin/catalog";
import { setSpaceStatus } from "@/modules/admin/catalog-actions";
import { missingForPublic } from "@/modules/admin/catalog-rules";
import type { OpenedRecord } from "@/modules/admin/open-record";
import { term } from "@/modules/taxonomy/data";

/** What the dialog shows for one space. null: it doesn't exist. */
export async function SpaceRecord(id: string): Promise<OpenedRecord | null> {
  const [{ locale, copy: { admin: old } }, space, history, latest] = await Promise.all([getI18n(), getSpaceView(id), historyPer("spaceId", [id]), listBookings({ spaceId: id, limit: 5 })]);
  if (!space) return null;
  const [copy, t] = [adminCopy[locale], catalogCopy[locale]];
  const title = spaceName(space, locale);
  const { bookings, entries } = history(id);
  const sum = lifetime(entries);
  const page = publicPage(space);
  const missing = missingForPublic({ ...space.stored });
  const errors = { failed: t.error.failed, incomplete: fmt(t.incompleteList, { fields: missing.map((f) => (old.fields as Record<string, string>)[f]).join(", ") }) };
  const about = !entries ? copy.notConnected : sum.unknown ? fmt(t.unknownShares, { count: sum.unknown }) : null;
  const next = (["published", "draft", "suspended", "archived"] as const).filter((status) => status !== space.status);
  return {
    title,
    body: (
      <>
        <div className="adm-profile">
          {space.partner ? <RecordLink kind="partner" id={space.partner.id}>{space.partner.name}</RecordLink> : <span>{t.noPartner}</span>}
          <span>{term(space.district)?.label[locale] ?? space.district}</span>
          {space.hourlyRate !== null && <span>{fmt(t.perHour, { price: money(space.hourlyRate) })}</span>}
          <Status value={space.status} labels={copy.space} />
          <div className="adm-tools">
            {page && <a href={page} target="_blank" rel="noopener" className="adm-btn"><AdminIcon name="site" size={16} />{t.view}</a>}
            <Link href={`/admin/spaces/${id}/edit`} className="adm-btn">{copy.edit}</Link>
          </div>
        </div>
        {space.stored.photos?.length > 0 && (
          <ul aria-label={t.photos} className="mt-4 grid list-none grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 p-0">
            {space.stored.photos.map((p, i) => (
              <li key={i} className={i ? undefined : "col-span-2 row-span-2"}>
                <Image src={p.url} alt={p.alt?.[locale] ?? ""} width={i ? 200 : 400} height={i ? 150 : 300} unoptimized={!p.url.startsWith("/")} className="aspect-[4/3] h-full w-full rounded-lg object-cover" />
              </li>
            ))}
          </ul>
        )}
        <h3 className="adm-h3 mt-6!">{t.allTime}</h3>
        <Figures items={[
          { label: copy.money.collected, value: sum.volume },
          { label: copy.money.refunds, value: sum.refunded },
          { label: copy.money.commission, value: sum.commission },
          { label: copy.money.hostShare, value: sum.hostShare },
        ]} />
        {about && <p className="adm-muted mb-6 text-[0.8125rem]">{about}</p>}
        <Heading level={3} link={bookings ? { href: `/admin/bookings?space=${id}`, label: t.viewAll, about: copy.nav.bookings } : undefined}>{copy.nav.bookings}{bookings !== null && ` · ${bookings}`}</Heading>
        {latest?.rows.length ? <BookingTable rows={latest.rows} label={copy.nav.bookings} locale={locale} hide="space" /> : <p className="adm-muted">{latest ? t.noBookings : copy.notConnected}</p>}
        <section id="record-status" tabIndex={-1} aria-labelledby="record-status-title" className="adm-section outline-none">
          <h3 id="record-status-title" className="adm-h3 mb-3">{t.changeStatus}</h3>
          <div className="adm-tools items-start">
            {next.map((status) => (
              <AdminAction
                key={status}
                action={setSpaceStatus.bind(null, id, status)}
                label={t.toSpace[status]}
                about={title}
                question={status === "suspended" || status === "archived" ? fmt(t.askSpace[status], { name: title }) : undefined}
                cancel={copy.cancel}
                pendingLabel={t.working}
                done={t.statusChanged}
                errors={errors}
                focus="record-status"
              />
            ))}
            {!bookings && <DeleteRecord action={deleteRow.bind(null, "spaces", id, false)} label={t.delete} about={title} question={fmt(old.deleteConfirm.spaces, { name: title })} cancel={copy.cancel} pendingLabel={t.working} done={t.deleted} errors={old.errors} kind="danger" />}
          </div>
        </section>
      </>
    ),
  };
}
