import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPage } from "@/components/account-page";
import { PhotoButton } from "@/components/photo-button";
import { PhotoGrid } from "@/components/photo-grid";
import { PhotoUpload } from "@/components/photo-upload";
import { fmt } from "@/i18n/format";
import { uploadsEnabled } from "@/lib/cloudinary";
import type { I18n } from "@/lib/locale";
import { deletePhoto } from "@/modules/photos/actions";
import { listOwnPhotos } from "@/modules/photos/repository";
import { listSpaces } from "@/modules/spaces/repository";

export const metadata: Metadata = { title: "My photos" };

export default function Page({ searchParams }: PageProps<"/account/photos">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <Photos searchParams={searchParams} />
    </Suspense>
  );
}

async function Photos({ searchParams }: Pick<PageProps<"/account/photos">, "searchParams">) {
  const { space } = await searchParams;
  const slug = typeof space === "string" ? space : undefined;
  return (
    <AccountPage path={`/account/photos${slug ? `?space=${encodeURIComponent(slug)}` : ""}`} title={(copy) => copy.photos.title}>
      {(i18n, user) => <MyPhotos i18n={i18n} userId={user.id} slug={slug} />}
    </AccountPage>
  );
}

// shortcut: anyone signed in can share photos of any space; require a completed booking once bookings are stored.
async function MyPhotos({ i18n: { copy: { photos: copy }, tx }, userId, slug }: { i18n: I18n; userId: string; slug?: string }) {
  if (!uploadsEnabled) return <p className="t-body mt-5 max-w-[44ch] text-fg-muted">{copy.disabled}</p>;
  const [spaces, photos] = await Promise.all([listSpaces(), listOwnPhotos(userId)]);
  const titles = new Map(spaces.map((s) => [s.slug, tx(s.title)]));
  const status = { pending: copy.pending, approved: copy.approved, rejected: copy.rejected };
  return (
    <>
      <p className="t-body mt-3 max-w-[60ch] text-fg-muted">{copy.intro}</p>
      <PhotoUpload spaces={[...titles].map(([slug, title]) => ({ slug, title }))} initialSlug={slug && titles.has(slug) ? slug : undefined} copy={copy} />
      {photos.length > 0 && (
        <div className="mt-12">
          <PhotoGrid photos={photos} alt={(p) => fmt(copy.alt, { space: titles.get(p.slug) ?? p.slug })}>
            {(p) => (
              <div className="mt-2 text-sm">
                <p>{titles.get(p.slug) ?? p.slug}</p>
                <p className="text-fg-muted">{status[p.status]}</p>
                <PhotoButton action={deletePhoto.bind(null, p.id)} label={copy.delete} pendingLabel={copy.working} failed={copy.errors.failed} confirmText={copy.deleteConfirm} />
              </div>
            )}
          </PhotoGrid>
        </div>
      )}
    </>
  );
}
