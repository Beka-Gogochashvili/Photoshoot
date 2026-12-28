import Link from "next/link";
import { fmt } from "@/i18n/format";
import { uploadsEnabled } from "@/lib/cloudinary";
import { getI18n } from "@/lib/locale";
import { listSpacePhotos } from "@/modules/photos/repository";
import { PhotoGrid } from "./photo-grid";

/** Approved photos people took at this space, and the way to add one's own. */
export async function SpacePhotos({ slug, title }: { slug: string; title: string }) {
  if (!uploadsEnabled) return null;
  const [{ copy }, photos] = await Promise.all([
    getI18n(),
    listSpacePhotos(slug).catch((error) => {
      console.error("shoot photos failed", error); // the listing itself must still open
      return [];
    }),
  ]);
  return (
    <section aria-labelledby="sd-shoots-title" className="sd-gallery">
      <h2 id="sd-shoots-title" className="sd-h2">{copy.photos.fromShoots}</h2>
      {photos.length > 0 && <PhotoGrid photos={photos} alt={() => fmt(copy.photos.alt, { space: title })} />}
      <Link href={`/account/photos?space=${encodeURIComponent(slug)}`} className="mt-4 inline-flex min-h-11 items-center border-b border-accent text-accent transition-colors hover:text-fg">{copy.photos.shareYours}</Link>
    </section>
  );
}
