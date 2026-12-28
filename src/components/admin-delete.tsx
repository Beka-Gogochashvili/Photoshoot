"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { deleteRow } from "@/modules/admin/actions";
import type { AdminError } from "@/modules/admin/collections";

/** Deletes one document after a question. `leave`: go to the table afterwards; without it the page stays. */
export function AdminDelete({ name, id, label, about, pendingLabel, confirmText, errors, leave }: { name: string; id: string; label: string; about: string; pendingLabel: string; confirmText: string; errors: Record<AdminError, string>; leave?: boolean }) {
  const [error, run, pending] = useActionState<AdminError | undefined>(async () => {
    try {
      const result = await deleteRow(name, id, leave);
      if (result) return result.error;
    } catch (error) {
      unstable_rethrow(error); // the redirect to the table
      return "failed"; // no connection
    }
    document.getElementById("admin-count")?.focus(); // this button goes away with its row
  }, undefined);
  return (
    <form action={run} onSubmit={(e) => (pending || !confirm(confirmText)) && e.preventDefault()}>
      <button type="submit" aria-label={pending ? undefined : `${label}: ${about}`} aria-disabled={pending || undefined} className="min-h-11 text-accent underline underline-offset-4 transition-colors hover:text-fg">{pending ? pendingLabel : label}</button>
      <p role="alert" className="max-w-[32ch] pb-2 text-sm whitespace-normal text-fg empty:hidden">{error && !pending ? errors[error] : ""}</p>
    </form>
  );
}
