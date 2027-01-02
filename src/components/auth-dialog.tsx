"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { AuthPanel, type AuthCopy, type AuthMode } from "@/components/auth-panel";
import { openDialog } from "@/components/spaces/open-dialog";

const MODES: Record<string, AuthMode> = { "/sign-in": "sign-in", "/sign-up": "sign-up" };

/**
 * Sign-in and sign-up over the current page, for signed-out visitors. Every link to /sign-in or /sign-up opens it, and signing in
 * leads back to the page behind it. The pages themselves stay: for direct visits, for returns from Google and without JavaScript.
 */
export function AuthDialog({ copy, close, google }: { copy: AuthCopy; close: string; google: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const outside = useRef(false); // the press began on the backdrop: selecting text out of a field must not close it
  const [view, setView] = useState<{ mode: AuthMode; next: string } | null>(null);
  const mode = view?.mode;
  const pathname = usePathname();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || location.pathname in MODES) return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.origin !== location.origin || !(link.pathname in MODES)) return;
      e.preventDefault(); // Next's links leave a prevented click alone
      // The account drawer goes first, so that closing this dialog gives the focus back to the button in the header.
      document.querySelector<HTMLDialogElement>(".drawer[open]")?.close();
      setView({ mode: MODES[link.pathname], next: new URLSearchParams(link.search).get("next") ?? location.pathname + location.search });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!mode) return;
    const d = dialog.current!;
    if (!d.open) openDialog(d);
    d.querySelector("h2")!.focus(); // the other form replaces this one, and the link that had the focus
  }, [mode]);
  useEffect(() => dialog.current?.close(), [pathname]);

  const onBackdrop = (e: ReactMouseEvent) => e.target === e.currentTarget;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="auth-title"
      className="auth-dialog"
      onClose={() => setView(null)}
      onMouseDown={(e) => { outside.current = onBackdrop(e); }}
      onClick={(e) => { if (outside.current && onBackdrop(e)) e.currentTarget.close(); }}
    >
      {view && (
        <div className="auth-card">
          <h2 id="auth-title" tabIndex={-1} className="t-section text-center outline-none">{view.mode === "sign-up" ? copy.signUpTitle : copy.signInTitle}</h2>
          <AuthPanel key={view.mode} mode={view.mode} copy={copy} next={view.next} google={google} />
          <form method="dialog" className="auth-close">
            <button aria-label={close}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m3 3 10 10M13 3 3 13" /></svg>
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
