import Image from "next/image";
import type { ReactNode } from "react";
import type { PhotoView } from "@/modules/photos/repository";

/** Shared photos, cropped to portrait tiles. Unoptimized: Cloudinary already serves them resized, and a deleted photo must not stay in Next's 31-day cache. */
export function PhotoGrid({ photos, alt, children }: { photos: PhotoView[]; alt: (photo: PhotoView) => string; children?: (photo: PhotoView) => ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
      {photos.map((p) => (
        <li key={p.id}>
          <div className="relative aspect-3/4 overflow-hidden rounded-photo bg-bone">
            {p.url && <Image src={p.url} alt={alt(p)} fill unoptimized className="object-cover" />}
          </div>
          {children?.(p)}
        </li>
      ))}
    </ul>
  );
}
