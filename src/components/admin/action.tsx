"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useRef } from "react";
import { announce } from "@/components/admin/toast";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";

/**
 * A button that runs one server action, says when it worked and shows why when it didn't. `question` asks first, in a dialog.
 * `focus`: where the keyboard goes afterwards, because the button often leaves with its row.
 */
export function AdminAction({ action, label, about, question, cancel, pendingLabel, done, errors, focus = "admin-count", kind, icon }: {
  action: () => Promise<{ error: string } | undefined>;
  label: string;
  about?: string;
  question?: string;
  cancel?: string;
  pendingLabel: string;
  done: string;
  errors: { failed: string } & Record<string, string>;
  focus?: string;
  kind?: "main" | "danger";
  icon?: AdminIconName; // shown instead of the label
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, run, pending] = useActionState<string | undefined>(async () => {
    try {
      const result = await action();
      if (result) return errors[result.error] ?? errors.failed;
    } catch (e) {
      unstable_rethrow(e); // the redirect to the table
      return errors.failed; // no connection
    }
    dialog.current?.close();
    announce(done);
    // Next keeps earlier pages in the document, hidden: take the one in sight.
    [...document.querySelectorAll<HTMLElement>(`#${focus}`)].find((el) => el.checkVisibility())?.focus({ preventScroll: true });
  }, undefined);
  // Not `disabled` while pending: that would drop keyboard focus.
  const submit = (
    <button type="submit" aria-disabled={pending || undefined} aria-label={question || !about || pending ? undefined : `${label}: ${about}`} className="adm-btn" data-kind={question ? "danger" : kind}>
      {pending ? pendingLabel : label}
    </button>
  );
  const failed = <p role="alert" className="adm-error">{pending ? "" : error}</p>;
  if (!question) return <form action={run} onSubmit={(e) => pending && e.preventDefault()}>{submit}{failed}</form>;
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label={about && `${label}: ${about}`} title={icon && label} className={icon ? "adm-icon" : "adm-btn"} data-kind={icon ? "danger" : kind}>
        {icon ? <AdminIcon name={icon} /> : label}
      </button>
      <dialog ref={dialog} aria-label={question} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="adm-ask">
        <p>{question}</p>
        <form action={run} onSubmit={(e) => pending && e.preventDefault()}>
          {failed}
          <button type="button" onClick={() => dialog.current?.close()} className="adm-btn">{cancel}</button>
          {submit}
        </form>
      </dialog>
    </>
  );
}
