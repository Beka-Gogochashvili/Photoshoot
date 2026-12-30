import Link from "next/link";
import { formatDayMonth } from "@/app/admin/format";
import { PhotoDecision } from "@/components/admin/moderation-decision";
import { PhotoImage } from "@/components/admin/moderation-image";
import { Empty, RecordLink, Status } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { moderationCopy } from "@/i18n/admin/moderation";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { firstWaiting } from "@/modules/photos/review";

/** The overview's card: the photo that has waited longest, with everything needed to decide. */
export async function WaitingPhoto() {
  const [{ locale, tx }, waiting] = await Promise.all([getI18n(), firstWaiting()]);
  const [shared, copy] = [adminCopy[locale], moderationCopy[locale]];
  if (!waiting) return <Empty icon="check" title={copy.empty.pending.title}><p>{copy.empty.pending.body}</p></Empty>;
  const { photo, next } = waiting;
  const space = tx(photo.space.title);
  return (
    <div className="adm-review">
      <Link href={`/admin/moderation?tab=pending&photo=${photo.id}`} aria-label={`${copy.review}: ${space}`} className="adm-shot">
        <PhotoImage src={photo.preview} alt={fmt(copy.alt, { space })} width={1000} height={750} missing={copy.noImage} eager className="absolute inset-0 size-full" />
      </Link>
      <div>
        <Status value={photo.status} labels={shared.photo} />
        <h3>{space}</h3>
        <dl className="adm-facts">
          <div><dt>{copy.uploaded}</dt><dd>{formatDayMonth(photo.createdAt, locale, true)}</dd></div>
          <div><dt>{copy.user}</dt><dd>{photo.user ? <RecordLink kind="user" id={photo.user.id}>{photo.user.name}</RecordLink> : copy.deletedUser}</dd></div>
        </dl>
        <PhotoDecision id={photo.id} status={photo.status} canApprove about={space} next={next && tx(next)} copy={copy} cancel={shared.cancel} />
      </div>
    </div>
  );
}
