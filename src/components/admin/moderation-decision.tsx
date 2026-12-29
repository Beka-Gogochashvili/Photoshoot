"use client";

import { useActionState, useId, useRef } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { announce } from "@/components/admin/toast";
import type { ModerationCopy } from "@/i18n/admin/moderation";
import { fmt } from "@/i18n/format";
import { approvePhoto, rejectPhoto } from "@/modules/photos/actions";
import type { PhotoStatus } from "@/modules/photos/repository";

/** Approve and reject, for a waiting photo or to change an earlier decision. Afterwards the page shows the next waiting photo by itself; `next` is its space, to say so; null where the page doesn't move on. */
export function PhotoDecision({ id, status, canApprove, about, next, copy, cancel }: { id: string; status: PhotoStatus; canApprove: boolean; about: string; next?: string | null; copy: ModerationCopy; cancel: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const hint = useId();
  const [error, run, pending] = useActionState<string | undefined, FormData>(async (_, data) => {
    const reason = data.get("reason"); // only the rejection form has it
    const failure = await (reason === null ? approvePhoto(id, status) : rejectPhoto(id, status, String(reason))).catch(() => ({ error: "failed" as const }));
    if (failure?.error === "failed") return copy.errors.failed;
    dialog.current?.close();
    const done = failure ? copy.errors.decided : reason === null ? copy.approved : status === "approved" ? copy.takenDown : copy.rejected;
    announce(status === "pending" && next !== null ? `${done} ${next ? fmt(copy.nextUp, { space: next }) : copy.lastOne}` : done);
    if (!next) document.getElementById("admin-title")?.focus(); // these buttons may be gone
  }, undefined);
  const once = (e: React.FormEvent) => pending && e.preventDefault(); // not `disabled`: that would drop keyboard focus
  const failed = <p role="alert" className="adm-error w-full">{pending ? "" : error}</p>;
  const question = status === "approved" ? copy.takeDownQuestion : copy.rejectQuestion;
  const reject = status === "approved" ? copy.takeDown : copy.reject;
  if (status === "rejected" && !canApprove) return null;
  return (
    <div className="adm-tools" aria-busy={pending}>
      {canApprove && status !== "approved" && (
        <form action={run} onSubmit={once}>
          {/* The second click of a double click would land on the next photo. */}
          <button type="submit" onClick={(e) => e.detail > 1 && e.preventDefault()} aria-disabled={pending || undefined} aria-label={`${copy.approve}: ${about}`} className="adm-btn" data-kind="main"><AdminIcon name="check" size={16} />{copy.approve}</button>
        </form>
      )}
      {status !== "rejected" && <>
        <button type="button" onClick={() => { form.current?.reset(); dialog.current?.showModal(); }} aria-disabled={pending || undefined} aria-label={`${reject}: ${about}`} className="adm-btn">{reject}</button>
        <dialog ref={dialog} aria-label={question} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div className="adm-dialoghead"><h2>{question}</h2></div>
          <p className="adm-muted mb-4 text-sm">{copy.kept}</p>
          <form ref={form} action={run} onSubmit={once}>
            <div className="adm-field">
              <label htmlFor={`${hint}-reason`}>{copy.reasonOptional}</label>
              <textarea id={`${hint}-reason`} name="reason" rows={3} maxLength={500} aria-describedby={hint} className="adm-input" />
              <p id={hint}>{copy.reasonHint}</p>
            </div>
            {failed}
            <div className="adm-tools mt-4">
              <button type="submit" aria-disabled={pending || undefined} className="adm-btn" data-kind="danger">{reject}</button>
              <button type="button" onClick={() => dialog.current?.close()} className="adm-btn">{cancel}</button>
            </div>
          </form>
        </dialog>
      </>}
      {failed}
    </div>
  );
}
