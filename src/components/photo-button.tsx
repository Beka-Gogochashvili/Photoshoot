"use client";

import { useActionState } from "react";

/** A small button that runs one photo action and says so when it fails. `confirmText` asks first. */
export function PhotoButton({ action, label, pendingLabel, failed, confirmText }: { action: () => Promise<{ error: string } | undefined>; label: string; pendingLabel: string; failed: string; confirmText?: string }) {
  const [error, run, pending] = useActionState(async () => {
    try {
      return Boolean(await action());
    } catch {
      return true; // no connection
    }
  }, false);
  return (
    <form action={run} onSubmit={(e) => (pending || (confirmText && !confirm(confirmText))) && e.preventDefault()}>
      <button type="submit" aria-disabled={pending || undefined} className="min-h-11 text-sm text-accent underline underline-offset-4 transition-colors hover:text-fg">{pending ? pendingLabel : label}</button>
      <p role="alert" className="text-sm text-fg empty:hidden">{error && !pending ? failed : ""}</p>
    </form>
  );
}
