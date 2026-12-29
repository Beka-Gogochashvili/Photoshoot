"use client";

import { useState, useTransition } from "react";
import { announce } from "@/components/admin/toast";
import { adminCopy } from "@/i18n/admin/common";
import { peopleCopy } from "@/i18n/admin/people";
import type { Locale } from "@/i18n/config";
import { saveDispute } from "@/modules/admin/dispute-actions";
import { NOTE_MAX, type DisputeError } from "@/modules/admin/people-rules";
import { DISPUTE_STATUSES, type DisputeStatus } from "@/modules/admin/records";

/** Changes the status of a dispute, adds a note, or both. After an error the note stays. */
export function DisputeForm({ id, status, locale }: { id: string; status: DisputeStatus; locale: Locale }) {
  const [shared, copy] = [adminCopy[locale], peopleCopy[locale].disputes];
  const [shown, setShown] = useState(status);
  const [to, setTo] = useState(status);
  const [note, setNote] = useState("");
  const [error, setError] = useState<DisputeError>();
  const [pending, start] = useTransition();
  if (shown !== status) { setShown(status); setTo(status); } // saved, or changed by someone else

  const save = () => start(async () => {
    const result = await saveDispute(id, status, to, note).catch(() => ({ error: "failed" as const })); // no connection
    setError(result?.error);
    if (result) return;
    setNote("");
    announce(copy.saved);
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!pending) save(); }} className="grid gap-4">
      <div className="adm-field">
        <label htmlFor="dispute-status">{shared.col.status}</label>
        <select id="dispute-status" value={to} onChange={(e) => setTo(e.target.value as DisputeStatus)} className="adm-input">
          {DISPUTE_STATUSES.map((s) => <option key={s} value={s}>{shared.dispute[s]}</option>)}
        </select>
      </div>
      <div className="adm-field">
        <label htmlFor="dispute-note">{copy.note}</label>
        <textarea id="dispute-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={NOTE_MAX} rows={3} aria-describedby="dispute-hint" className="adm-input" />
        <p id="dispute-hint">{copy.noteHint}</p>
      </div>
      <div className="adm-tools">
        {/* Not `disabled` while pending: that would drop keyboard focus. */}
        <button type="submit" aria-disabled={pending || undefined} className="adm-btn" data-kind="main">{pending ? copy.saving : shared.save}</button>
        <span className="adm-sub">{copy.safe}</span>
      </div>
      <p role="alert" className="adm-error">{error && !pending ? copy.errors[error] : ""}</p>
    </form>
  );
}
