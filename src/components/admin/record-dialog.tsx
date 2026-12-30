"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { parseRecord } from "@/components/admin/record-link";
import { onChange } from "@/components/admin/toast";
import type { AdminCopy } from "@/i18n/admin/common";
import type { OpenedRecord, openRecord } from "@/modules/admin/open-record";

type State = { hash: string; record?: OpenedRecord | null; failed?: boolean };

const MOVED = "framespot:record-moved";
const watch = (changed: () => void) => {
  for (const event of ["hashchange", MOVED]) window.addEventListener(event, changed);
  return () => { for (const event of ["hashchange", MOVED]) window.removeEventListener(event, changed); };
};
const current = () => (parseRecord(location.hash) ? location.hash : "");

/**
 * One record over the page that is open: partner, space, booking or user. It follows the address (`#booking-<id>`), so links between
 * records work everywhere, Back returns to the record or page before, and the page underneath keeps its place and filters.
 * `open` comes from the layout: imported here, the records' own client components would be missing from the pages' build.
 */
export function RecordDialog({ open, copy }: { open: typeof openRecord; copy: Pick<AdminCopy, "close" | "notFound" | "loadFailed" | "retry" | "shell"> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const params = useSearchParams();
  const hash = useSyncExternalStore(watch, current, () => "");
  // Links to another page change the address without a hashchange event, and only after this has rendered: look again then.
  useEffect(() => { window.dispatchEvent(new Event(MOVED)); }, [path, params]);
  // The browser follows "#…" links without telling Next, which then drops the record from the address when it next refreshes the page.
  useEffect(() => {
    const follow = (e: MouseEvent) => {
      const link = e.target instanceof Element && e.target.closest('a[href^="#"]');
      if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !parseRecord(link.getAttribute("href")!)) return;
      e.preventDefault();
      if (link.getAttribute("href") !== location.hash) history.pushState(null, "", link.getAttribute("href"));
      window.dispatchEvent(new Event(MOVED));
    };
    document.addEventListener("click", follow);
    return () => document.removeEventListener("click", follow);
  }, []);
  const [loaded, setLoaded] = useState<State | null>(null);
  const state = !hash ? null : loaded?.hash === hash ? loaded : { hash };

  const load = useCallback((wanted: string) => {
    const target = parseRecord(wanted);
    if (!target) return;
    open(target.kind, target.id)
      .then((record): State => ({ hash: wanted, record }), (): State => ({ hash: wanted, failed: true }))
      .then((next) => { if (current() === wanted) setLoaded(next); }); // another record may have been opened meanwhile
  }, [open]);

  useEffect(() => {
    if (!hash) return dialog.current?.close();
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo({ top: 0 });
    load(hash);
    return onChange(() => load(hash)); // something in it was changed
  }, [hash, load]);

  const closed = () => {
    if (current()) history.pushState(null, "", location.pathname + location.search);
    setLoaded(null);
    window.dispatchEvent(new Event(MOVED));
  };
  const record = state?.record;
  const title = record?.title ?? (state?.failed || record === null ? "" : copy.shell.loading);
  return (
    <dialog ref={dialog} aria-labelledby="admin-record-title" data-wide={state?.hash.startsWith("#booking") ? undefined : true} onClose={(e) => e.target === e.currentTarget && closed()} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="adm-dialog">
      <div className="adm-dialoghead">
        <h2 id="admin-record-title">{title}</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label={copy.close} title={copy.close} className="adm-icon"><AdminIcon name="close" /></button>
      </div>
      {state && (
        state.failed ? <div role="alert"><p className="adm-muted">{copy.loadFailed}</p><button type="button" onClick={() => { setLoaded(null); load(state.hash); }} className="adm-btn mt-4">{copy.retry}</button></div>
        : record === null ? <p role="alert" className="adm-muted">{copy.notFound}</p>
        : record ? record.body
        : <div aria-hidden="true" className="grid min-h-64 content-start gap-5 pt-2">{[70, 100, 85, 100, 60].map((w, i) => <span key={i} className="adm-bone" style={{ width: `${w}%` }} />)}</div>
      )}
    </dialog>
  );
}
