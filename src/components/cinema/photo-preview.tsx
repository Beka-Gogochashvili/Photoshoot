import Image from "next/image";
import Link from "next/link";
import type { Ref } from "react";
import { frameNumber, type FilmCopy, type FilmItem } from "@/components/cinema/film-carousel";

/** Which sleeve's photograph is shown, its proportions, and the smaller copy already on the sleeve. */
export type Shown = { i: number; ratio: number; small?: string };

/** The whole photograph of one sleeve. film-reel.ts opens and closes it through the shutter. */
export function PhotoPreview({ ref, item, shown, mono, copy }: { ref: Ref<HTMLDialogElement>; item: FilmItem; shown: Shown; mono: boolean; copy: FilmCopy }) {
  return (
    <dialog ref={ref} aria-label={`${copy.preview}: ${item.title}`} data-mono={mono || undefined} className="fr-preview">
      {/* Nothing to download until a sleeve has been opened. */}
      {shown.small !== undefined && (
        <div className="fr-sheet">
          <div>
            <p className="fr-meta">FS / {frameNumber(shown.i)} — 35 MM</p>
            <h2>{item.title}</h2>
            <p className="fr-meta">{item.place}</p>
            <Link href={`/spaces/${item.slug}`} className="fr-visit">{copy.visit} ↗</Link>
          </div>
          <Image
            key={item.slug}
            src={item.photos[0].src}
            alt={item.title}
            width={Math.round(shown.ratio * 1200)}
            height={1200}
            sizes="(max-width: 800px) 84vw, 52vw"
            loading="eager"
            style={{ backgroundImage: shown.small && `url("${shown.small}")` }} // shown until the larger file arrives
          />
          <button type="button" aria-label={copy.close}>×</button>
        </div>
      )}
    </dialog>
  );
}
