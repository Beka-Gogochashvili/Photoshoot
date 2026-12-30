"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { AdminIcon } from "@/components/admin/icon";

/** One dispute over the list. It is part of the address: closing goes to `back`, the list as it was. */
export function DisputeDialog({ title, close, back, children }: { title: string; close: string; back: string; children: ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-labelledby="dispute-title" data-wide onClose={() => router.push(back, { scroll: false })} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="adm-dialog">
      <div className="adm-dialoghead">
        <h2 id="dispute-title">{title}</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label={close} title={close} className="adm-icon"><AdminIcon name="close" /></button>
      </div>
      {children}
    </dialog>
  );
}
