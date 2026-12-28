"use client";

import { useState, type FormEvent } from "react";
import { fmt } from "@/i18n/format";
import type en from "@/i18n/dictionaries/en.json";
import { IMAGE_TYPES, tooLarge } from "@/lib/image-file";
import { sharePhoto } from "@/modules/photos/actions";

type Copy = (typeof en)["photos"];

const field = "mt-1.5 block min-h-12 w-full rounded-control border border-line-strong bg-surface px-3 text-base text-fg";

/** Choose the space, choose photos, send them for approval. */
export function PhotoUpload({ spaces, initialSlug, copy }: { spaces: { slug: string; title: string }[]; initialSlug?: string; copy: Copy }) {
  const [progress, setProgress] = useState<string>();
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (progress) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const slug = String(data.get("space"));
    const files = data.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return;
    if (files.some(tooLarge)) return setMessage(copy.errors.size);

    setMessage("");
    let done = 0;
    let error: keyof Copy["errors"] | undefined;
    try {
      for (const file of files) {
        setProgress(fmt(copy.progress, { current: done + 1, total: files.length }));
        error = (await sharePhoto(slug, file))?.error;
        if (error) break;
        done++;
      }
    } catch {
      error = "failed";
    }
    setProgress(undefined);
    form.reset();
    setMessage([done > 0 && fmt(copy.sent, { count: done, total: files.length }), error && copy.errors[error]].filter(Boolean).join(" "));
  }

  return (
    <form onSubmit={submit} className="mt-8 flex max-w-[26rem] flex-col gap-5">
      <label className="text-sm text-fg-muted">
        {copy.space}
        <select name="space" required defaultValue={initialSlug ?? ""} className={field}>
          <option value="" disabled>{copy.chooseSpace}</option>
          {spaces.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}
        </select>
      </label>
      <label className="text-sm text-fg-muted">
        {copy.files}
        <input name="photos" type="file" accept={IMAGE_TYPES} multiple required aria-describedby="photos-hint" className={`${field} py-3`} />
      </label>
      <p id="photos-hint" className="text-sm text-fg-muted">{copy.hint}</p>
      <button type="submit" aria-disabled={Boolean(progress) || undefined} className="btn">{progress ?? copy.send}</button>
      <p role="status" className="text-[15px] text-fg empty:hidden">{message}</p>
    </form>
  );
}
