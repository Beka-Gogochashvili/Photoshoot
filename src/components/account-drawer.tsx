"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

const ID = "account-drawer";
/** Opens the drawer without this page's scripts, in browsers that know the attributes; React has no types for them yet. */
const NATIVE = { command: "show-modal", commandfor: ID };

/** Header button that opens the account drawer. */
export function AccountButton({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  const open = () => {
    const drawer = document.getElementById(ID) as HTMLDialogElement;
    if (drawer.open) return;
    // The page stops scrolling while the drawer is open; the room of its scrollbar is kept, so nothing moves (globals.css).
    const page = document.documentElement;
    page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
    drawer.showModal();
  };
  return <button type="button" aria-haspopup="dialog" aria-label={label} onClick={open} className={className} {...NATIVE}>{children}</button>;
}

/** Account panel at the right edge of the screen. The browser's own modal dialog keeps the focus inside, closes on Escape and gives the focus back. */
export function AccountDrawer({ label, close, children }: { label: string; close: string; children: ReactNode }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  useEffect(() => drawer.current?.close(), [pathname]);

  const onClick = (e: MouseEvent<HTMLDialogElement>) => {
    // The backdrop belongs to the dialog itself; everything in the panel is inside .drawer-body.
    if (e.target === e.currentTarget || (e.target as Element).closest("a")) e.currentTarget.close();
  };
  return (
    <dialog ref={drawer} id={ID} aria-label={label} onClick={onClick} className="drawer">
      <div className="drawer-body">
        {children}
        <form method="dialog" className="drawer-close">
          <button aria-label={close}>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m3 3 10 10M13 3 3 13" /></svg>
          </button>
        </form>
      </div>
    </dialog>
  );
}
