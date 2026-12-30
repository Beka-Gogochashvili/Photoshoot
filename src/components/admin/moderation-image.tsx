"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { AdminIcon } from "@/components/admin/icon";
import type { AdminCopy } from "@/i18n/admin/common";
import type { ModerationCopy } from "@/i18n/admin/moderation";

/** A shoot photo from Cloudinary, already sized there. An icon stands in when there is no image, or it doesn't load. */
export function PhotoImage({ src, alt, width, height, missing, eager, className }: { src: string | null; alt: string; width: number; height: number; missing: string; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <span role={alt ? "img" : undefined} aria-label={alt ? `${alt}. ${missing}` : undefined} title={missing} className={`grid place-items-center bg-(--surface-2) text-(--accent) ${className ?? ""}`}><AdminIcon name="noImage" /></span>;
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      ref={(img) => { if (img?.complete && !img.naturalWidth) setFailed(src); }} // it failed before React was there to hear it
      onError={() => setFailed(src)}
      className={className}
    />
  );
}

/** The photo under review; it opens as large as the screen allows. */
export function PhotoZoom({ preview, large, original, alt, title, copy, close }: { preview: string; large: string; original: string; alt: string; title: string; copy: ModerationCopy; close: AdminCopy["close"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`${copy.fullSize}: ${alt}`} title={copy.fullSize} className="adm-inspect aspect-4/3 max-h-[460px] w-full max-[1100px]:max-h-[320px]">
        <PhotoImage src={preview} alt={alt} width={1000} height={750} missing={copy.noImage} eager className="size-full!" />
      </button>
      <dialog ref={dialog} aria-label={alt} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="max-w-[94vw]!">
        <div className="adm-dialoghead">
          <h2>{title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={close} title={close} className="adm-icon"><AdminIcon name="close" /></button>
        </div>
        {/* Lazy: nothing is loaded before the dialog opens. */}
        <PhotoImage src={large} alt={alt} width={1600} height={1200} missing={copy.noImage} className="h-[68dvh] w-full rounded-lg object-contain" />
        <a href={original} target="_blank" rel="noopener" className="adm-btn mt-4"><AdminIcon name="site" size={16} />{copy.original}</a>
      </dialog>
    </>
  );
}
