"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HeroHold } from "@/components/hero-slides";
import { DAY, MonthCalendar, toISO, toUTC, type CalendarCopy } from "@/components/month-calendar";
import { tbilisiNow } from "@/lib/tbilisi-now";

export type DateTimeCopy = CalendarCopy & {
  label: string; anyDate: string; note: string; dialog: string;
  startTime: string; endTime: string; clear: string; done: string; endAfterStart: string;
};

// shortcut: whole hours 08:00–22:00 until hosts publish real opening hours (booking engine, phase 4).
const STARTS = Array.from({ length: 14 }, (_, i) => `${String(i + 8).padStart(2, "0")}:00`);
const ENDS = Array.from({ length: 14 }, (_, i) => `${String(i + 9).padStart(2, "0")}:00`);
const AHEAD_DAYS = 365;
const CLOSE_MS = 200;
const hourOf = (t: string) => Number(t.slice(0, 2));
const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

const CalendarIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 22 22" className="fh-icon fh-icon-cal" fill="none" stroke="currentColor" strokeWidth="1.3">
    <rect x="1.5" y="3.5" width="19" height="17" rx="2" />
    <path d="M1.5 8.5h19M6.5 1v4.5M15.5 1v4.5" />
  </svg>
);

/**
 * Hero Date field: a button that opens one panel under the whole search bar (a bottom sheet on phones) with the
 * month calendar (38.2%) and start/end times (61.8%). Values go to /spaces as date=YYYY-MM-DD, start=HH:00, end=HH:00;
 * all are optional and nothing checks availability yet.
 */
export function HeroDateTime({ date: initialDate, start: initialStart, end: initialEnd, copy }: { date?: string; start?: string; end?: string; copy: DateTimeCopy }) {
  const [date, setDate] = useState(initialDate ?? null);
  const [start, setStart] = useState(initialStart ?? null);
  const [end, setEnd] = useState(initialEnd ?? null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<null | { target: HTMLElement; now: { today: string; hour: number } }>(null);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const hold = useContext(HeroHold);

  const show = () => {
    clearTimeout(timer.current);
    setClosing(false);
    // Desktop: inside the search bar's box so it hangs from the bar's edges. Phones: a sheet on <body>.
    const desktop = matchMedia("(width >= 64rem)").matches;
    const target = desktop ? trigger.current?.closest<HTMLElement>(".fh-form") : document.body;
    if (!target) return;
    setOpen({ target, now: tbilisiNow() });
    hold(true);
  };
  const hide = (refocus = true) => {
    if (!open || closing) return;
    setClosing(true);
    hold(false);
    timer.current = setTimeout(() => { setOpen(null); setClosing(false); }, CLOSE_MS);
    if (refocus) trigger.current?.focus();
  };

  // Outside click closes and keeps the values.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !trigger.current?.contains(t)) hide(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const today = open?.now.today ?? "";
  const nowHour = open?.now.hour ?? -1;
  const startPast = (t: string) => date === today && hourOf(t) <= nowHour;

  const pickDate = (iso: string) => {
    setDate(iso);
    if (start && iso === today && hourOf(start) <= nowHour) { setStart(null); setEnd(null); }
  };
  const pickStart = (t: string) => {
    setStart(t);
    if (end && hourOf(end) <= hourOf(t)) { setEnd(null); setError(copy.endAfterStart); } else setError("");
  };
  const pickEnd = (t: string) => {
    if (start && hourOf(t) <= hourOf(start)) return setError(copy.endAfterStart);
    setEnd(t);
    setError("");
  };
  const clear = () => { setDate(null); setStart(null); setEnd(null); setError(""); };

  // Once picked, the hours replace the "Date" caption, so neither line truncates in a narrow bar.
  const times = start ? `${start}${end ? `–${end}` : ""}` : end ? `–${end}` : "";

  return (
    <div className="fh-field group">
      <span aria-hidden="true" className="fh-label fh-date-label">{times || copy.label}</span>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!open && !closing}
        aria-label={`${copy.label}: ${date ? ddmmyyyy(date) : copy.anyDate}${times ? `, ${times}` : ""}`}
        aria-describedby="date-note"
        onClick={() => (open && !closing ? hide() : show())}
        className="fh-control fh-date-btn"
      >
        {date ? ddmmyyyy(date) : copy.anyDate}
      </button>
      <CalendarIcon />
      <span id="date-note" className="sr-only">{copy.note}</span>
      {date && <input type="hidden" name="date" value={date} />}
      {start && <input type="hidden" name="start" value={start} />}
      {end && <input type="hidden" name="end" value={end} />}
      {open && createPortal(
        <>
          {/* Phones only; on desktop the hero dims through CSS (.fh-stage:has(.fh-dt)). */}
          {open.target === document.body && <div aria-hidden="true" className="fh-dt-backdrop" data-closing={closing || undefined} />}
          <div
            ref={panel}
            role="dialog"
            aria-modal={open.target === document.body || undefined}
            aria-label={copy.dialog}
            tabIndex={-1}
            className="fh-dt"
            data-closing={closing || undefined}
            onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); hide(); } }}
          >
            <div className="fh-dt-cal">
              <MonthCalendar value={date} today={today} min={today} max={toISO(toUTC(today) + AHEAD_DAYS * DAY)} copy={copy} onSelect={pickDate} autoFocus />
            </div>
            <div className="fh-dt-side">
              <div className="fh-dt-times">
                <fieldset className="fh-dt-set">
                  <legend className="fh-dt-legend">{copy.startTime}</legend>
                  <div className="fh-dt-grid">
                    {STARTS.map((t) => (
                      <button key={t} type="button" disabled={startPast(t)} aria-pressed={t === start} onClick={() => pickStart(t)} className="fh-dt-time">{t}</button>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="fh-dt-set">
                  <legend className="fh-dt-legend">{copy.endTime}</legend>
                  <div className="fh-dt-grid">
                    {ENDS.map((t) => (
                      <button key={t} type="button" disabled={(!!start && hourOf(t) <= hourOf(start)) || (!start && startPast(t))} aria-pressed={t === end} onClick={() => pickEnd(t)} className="fh-dt-time">{t}</button>
                    ))}
                  </div>
                </fieldset>
              </div>
              <p role="alert" className="fh-dt-error">{error}</p>
              <div className="fh-dt-foot">
                <p className="fh-dt-note">{copy.note}</p>
                <button type="button" onClick={clear} className="fh-dt-clear">{copy.clear}</button>
                <button type="button" onClick={() => hide()} className="fh-dt-done">{copy.done}</button>
              </div>
            </div>
          </div>
        </>,
        open.target,
      )}
    </div>
  );
}
