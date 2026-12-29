import Link from "next/link";
import { AdminAction } from "@/components/admin/action";
import { AdminIcon } from "@/components/admin/icon";
import { PhotoImage } from "@/components/admin/moderation-image";
import { RecordLink } from "@/components/admin/ui";
import { AdminValue } from "@/components/admin/value";
import { readOnlyReason, rowName, tableHref } from "@/app/admin/format";
import { moderationCopy } from "@/i18n/admin/moderation";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { deleteRow } from "@/modules/admin/actions";
import { fieldsOf, type CollectionName, type Field, type Row } from "@/modules/admin/collections";
import { photoAddresses, recordsOfUser, userEmails } from "@/modules/admin/repository";

/** Edit and delete, wherever a record is shown. `compact`: icons, for a table row. `leave`: go to the table once it is deleted. */
export function RecordActions({ name, row, i18n: { locale, copy: { admin: copy } }, compact, leave }: { name: CollectionName; row: Row; i18n: I18n; compact?: boolean; leave?: boolean }) {
  const about = rowName(row, locale);
  return (
    <>
      {!readOnlyReason(name, row) && (
        <Link href={`/admin/${name}/${row.id}/edit`} aria-label={`${copy.edit}: ${about}`} title={compact ? copy.edit : undefined} className={compact ? "adm-icon" : "adm-btn"} data-kind={leave ? "main" : undefined}>
          {compact ? <AdminIcon name="edit" /> : copy.edit}
        </Link>
      )}
      <AdminAction
        action={deleteRow.bind(null, name, row.id, leave)}
        label={copy.delete}
        about={about}
        icon={compact ? "delete" : undefined}
        question={fmt(copy.deleteConfirm[name], { name: about })}
        cancel={copy.cancel}
        pendingLabel={copy.working}
        done={copy.deleted}
        errors={copy.errors}
      />
    </>
  );
}

/** Everything a document holds, except secrets. */
export async function AdminRecord({ name, row, i18n }: { name: CollectionName; row: Row; i18n: I18n }) {
  const { copy: { admin: copy } } = i18n;
  const readOnly = readOnlyReason(name, row);
  const [people, photo, theirs] = await Promise.all([
    userEmails([row]),
    name === "shootPhotos" ? photoAddresses([row.id], "c_limit,w_1600") : null,
    name === "user" ? recordsOfUser(row.id) : null,
  ]);
  const fields: Field[] = [...fieldsOf(name).filter((f) => f.kind !== "image"), { name: "id", kind: "text" }];
  return (
    <>
      {readOnly && <p className="adm-note"><AdminIcon name="info" />{copy.readOnly[readOnly]}</p>}
      <div className={photo?.[row.id] ? "adm-split" : "max-w-[900px]"}>
        <dl className="adm-receipt adm-panel my-0! py-2! [&>div:last-child]:border-0! [&_pre]:text-xs [&_pre]:whitespace-pre-wrap">
          {fields.map((f) => (
            <div key={f.name}>
              <dt>{f.name === "id" ? copy.id : f.name === "userId" ? copy.values.user : (copy.fields as Record<string, string>)[f.name]}</dt>
              <dd>{f.name === "hostId" && row.hostId ? <RecordLink kind="partner" id={String(row.hostId)}>{String(row.hostId)}</RecordLink> : <AdminValue field={f} value={row[f.name]} i18n={i18n} people={people} full />}</dd>
            </div>
          ))}
          {theirs?.map(({ name: other, count }) => (
            <div key={other}>
              <dt>{copy.collections[other]}</dt>
              <dd>{count ? <Link href={tableHref(other, { filters: { userId: row.id } })} className="adm-link">{count.toLocaleString(i18n.locale)}</Link> : <span className="adm-muted">0</span>}</dd>
            </div>
          ))}
        </dl>
        {photo?.[row.id] && (
          <a href={photo[row.id]} target="_blank" rel="noopener" aria-label={copy.openImage} className="adm-inspect my-0! aspect-4/3 max-h-[460px]">
            <PhotoImage src={photo[row.id]} alt="" width={1600} height={1200} missing={moderationCopy[i18n.locale].noImage} eager className="size-full!" />
          </a>
        )}
      </div>
    </>
  );
}
