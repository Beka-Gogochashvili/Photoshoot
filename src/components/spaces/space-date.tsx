"use client";

import { useRef, useState } from "react";
import { DateTimeChoice, useDateTime, type DateTimeCopy } from "@/components/hero-date-time";
import { dayName } from "@/components/locations";
import { openDialog } from "@/components/spaces/open-dialog";
import { tbilisiNow } from "@/lib/tbilisi-now";

const GAP = 8;
const EDGE = 12;

/**
 * Date and hours for the /spaces forms: the hero's choices (useDateTime) in a dialog of its own. It hangs from its button on a large
 * screen and is a bottom sheet on a phone (spaces.css). Each form on the page has one, so values travel as hidden fields.
 */
export function SpaceDate({ initial, copy, id }: { initial: { date?: string; start?: string; end?: string }; copy: DateTimeCopy; id: string }) {
  const value = useDateTime(initial, copy);
  const [now, setNow] = useState<ReturnType<typeof tbilisiNow> | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const text = [value.date ? dayName(value.date, copy.months) : copy.anyDate, value.times].filter(Boolean).join(", ");

  const place = () => {
    const [d, t] = [dialog.current, trigger.current];
    if (!d?.open || !t) return;
    const at = t.getBoundingClientRect();
    const fit = (want: number, size: number, room: number) => Math.max(EDGE, Math.min(want, room - size - EDGE));
    d.style.setProperty("--x", `${fit(at.left, d.offsetWidth, innerWidth)}px`);
    d.style.setProperty("--y", `${fit(at.bottom + GAP, d.offsetHeight, innerHeight)}px`);
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-label={`${copy.label}: ${text}`}
        onClick={() => { setNow(tbilisiNow()); openDialog(dialog.current!); requestAnimationFrame(place); }}
        className="sp-control sp-date-btn"
      >
        {text}
      </button>
      {value.date && <input type="hidden" name="date" value={value.date} />}
      {value.start && <input type="hidden" name="start" value={value.start} />}
      {value.end && <input type="hidden" name="end" value={value.end} />}
      <dialog
        ref={dialog}
        aria-label={copy.dialog}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onClose={(e) => { e.stopPropagation(); setNow(null); }} // the calendar starts fresh next time; the filter dialog around it stays open
        className="sp-dialog sp-date"
      >
        {now && <div className="sp-date-body"><DateTimeChoice value={value} now={now} copy={copy} onDone={() => dialog.current!.close()} /></div>}
      </dialog>
    </>
  );
}
