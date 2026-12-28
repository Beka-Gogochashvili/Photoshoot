import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage, requireAdmin } from "@/components/admin-page";
import { PhotoButton } from "@/components/photo-button";
import { PhotoGrid } from "@/components/photo-grid";
import { fmt } from "@/i18n/format";
import { approvePhoto, rejectPhoto } from "@/modules/photos/actions";
import { listPhotosToReview } from "@/modules/photos/repository";
import { listSpaces } from "@/modules/spaces/repository";

export const metadata: Metadata = { title: "Review photos", robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <Review />
    </Suspense>
  );
}

async function Review() {
  const i18n = await requireAdmin("/admin/photos");
  const { copy: { photos: copy }, tx } = i18n;
  const [photos, spaces] = await Promise.all([listPhotosToReview(), listSpaces()]);
  const title = (slug: string) => { const s = spaces.find((x) => x.slug === slug); return s ? tx(s.title) : slug; };
  const button = { pendingLabel: copy.working, failed: copy.errors.failed };
  return (
    <AdminPage i18n={i18n} current="shootPhotos" title={copy.review}>
      {photos.length ? <div className="mt-8"><PhotoGrid photos={photos} alt={(p) => fmt(copy.alt, { space: title(p.slug) })}>
        {(p) => (
          <div className="mt-2 text-sm">
            {p.url && <a href={p.url} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-accent">{title(p.slug)}</a>}
            <p className="text-fg-muted">{p.status === "pending" ? copy.pending : copy.approved}</p>
            <div className="flex flex-wrap gap-x-5">
              {p.status === "pending" && <PhotoButton action={approvePhoto.bind(null, p.id)} label={copy.approve} {...button} />}
              <PhotoButton action={rejectPhoto.bind(null, p.id)} label={p.status === "pending" ? copy.reject : copy.takeDown} confirmText={copy.rejectConfirm} {...button} />
            </div>
          </div>
        )}
      </PhotoGrid></div> : <p className="t-body mt-5 text-fg-muted">{copy.reviewEmpty}</p>}
    </AdminPage>
  );
}
