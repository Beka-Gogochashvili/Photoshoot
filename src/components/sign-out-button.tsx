"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import { signOut } from "@/modules/auth/actions";

/** Ends the session and goes home. One request at a time; if it fails, the person stays signed in and is told so. */
export function SignOutButton({ label, pendingLabel, failed, className }: { label: string; pendingLabel: string; failed: string; className: string }) {
  const [error, action, pending] = useActionState(async () => {
    try {
      return Boolean(await signOut());
    } catch (e) {
      unstable_rethrow(e); // the redirect home
      return true; // no connection
    }
  }, false);
  return (
    // Not `disabled` while pending: that would drop keyboard focus.
    <form action={action} onSubmit={(e) => pending && e.preventDefault()} className="account-out">
      <button type="submit" aria-disabled={pending || undefined} className={className}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 4H5.5v16H10M15.5 8l4 4-4 4M19.5 12H10" />
        </svg>
        {pending ? pendingLabel : label}
      </button>
      <p role="alert" className="text-[13px] leading-snug text-fg empty:hidden">{error && !pending ? failed : ""}</p>
    </form>
  );
}
