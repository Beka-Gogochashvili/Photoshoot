"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type en from "@/i18n/dictionaries/en.json";
import { IMAGE_TYPES, tooLarge } from "@/lib/image-file";
import { changeAvatar } from "@/modules/photos/actions";

type Copy = (typeof en)["photos"];

/** Profile picture with a "Change photo" button. Choosing a file uploads it at once. */
export function AvatarForm({ image, enabled, copy }: { image?: string | null; enabled: boolean; copy: Copy }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "busy" | "saved" | keyof Copy["errors"]>("idle");
  const busy = status === "busy";

  async function change(file: File) {
    if (tooLarge(file)) return setStatus("size");
    setStatus("busy");
    try {
      const failure = await changeAvatar(file);
      if (failure) return setStatus(failure.error);
      setStatus("saved");
      router.refresh(); // the header shows the picture too
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="mt-8 flex flex-wrap items-center gap-5">
      <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-bone text-fg-muted">
        {image ? <Image src={image} alt={copy.avatarAlt} fill unoptimized referrerPolicy="no-referrer" className="object-cover" /> : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <circle cx="12" cy="7.75" r="4" /><path d="M4.25 20.5c.5-4.1 3.7-6.25 7.75-6.25s7.25 2.15 7.75 6.25" />
          </svg>
        )}
      </span>
      <div>
        {enabled ? (
          <label className="inline-flex min-h-11 cursor-pointer items-center border-b border-accent text-accent transition-colors focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-accent hover:text-fg">
            {busy ? copy.uploading : copy.changeAvatar}
            <input
              type="file"
              accept={IMAGE_TYPES}
              className="sr-only"
              onClick={(e) => busy && e.preventDefault()}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = ""; // so the same file can be chosen again
                if (file) change(file);
              }}
            />
          </label>
        ) : <p className="text-sm text-fg-muted">{copy.disabled}</p>}
        <p role="status" className="mt-2 text-sm text-fg empty:hidden">{status === "idle" || busy ? "" : status === "saved" ? copy.avatarSaved : copy.errors[status]}</p>
      </div>
    </div>
  );
}
