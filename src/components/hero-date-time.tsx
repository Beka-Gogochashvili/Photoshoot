"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { InlineScript } from "@/components/inline-script";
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
/** Where the panel fits on the bar (the same query as in hero.css). Elsewhere, touch screens included, it is a sheet. */
const ON_BAR = "(width >= 64rem) and (height >= 700px) and (pointer: fine)";
/** Remembers a click on the date button from before React runs the page: where the page stood, or null after a click elsewhere. */
const EARLY_CLICK = `window.dateClick||addEventListener("click",window.dateClick=e=>{dateClick.at=e.target.closest(".ch-date-btn")?scrollY:null},true)`;
declare global {
  interface Window { dateClick?: ((e: Event) => void) & { at?: number | null } }
}
const hourOf = (t: string) => Number(t.slice(0, 2));
const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

const CalendarIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className="ch-calendar" fill="none" stroke="currentColor" strokeWidth="1.6">
    <rect x="2" y="4" width="16" height="14" rx="2" />
    <path d="M2 8h16M6 1v6M14 1v6" />
  </svg>
);

/** What the visitor chose, and the rules of choosing. The search bar's panel and the phone sheet share one of these. */
export function useDateTime(initial: { date?: string; start?: string; end?: string }, copy: DateTimeCopy) {
  const [date, setDate] = useState(initial.date ?? null);
  const [start, setStart] = useState(initial.start ?? null);
  const [end, setEnd] = useState(initial.end ?? null);
  const [error, setError] = useState("");
  return {
    date, start, end, error,
    /** "14/02/2027", and "10:00–12:00". Empty when nothing is chosen. */
    day: date ? ddmmyyyy(date) : "",
    times: start ? `${start}${end ? `–${end}` : ""}` : end ? `–${end}` : "",
    pickDate(iso: string, now: Now) {
      setDate(iso);
      if (start && iso === now.today && hourOf(start) <= now.hour) { setStart(null); setEnd(null); }
    },
    pickStart(t: string) {
      setStart(t);
      if (end && hourOf(end) <= hourOf(t)) { setEnd(null); setError(copy.endAfterStart); } else setError("");
    },
    pickEnd(t: string) {
      if (start && hourOf(t) <= hourOf(start)) return setError(copy.endAfterStart);
      setEnd(t);
      setError("");
    },
    clear() { setDate(null); setStart(null); setEnd(null); setError(""); },
  };
}
type Now = ReturnType<typeof tbilisiNow>;
export type DateTime = ReturnType<typeof useDateTime>;

/** The month calendar, the start and end times, Clear and Done. */
export function DateTimeChoice({ value, now, copy, onDone }: { value: DateTime; now: Now; copy: DateTimeCopy; onDone: () => void }) {
  const { date, start, end } = value;
  const startPast = (t: string) => date === now.today && hourOf(t) <= now.hour;
  return (
    <>
      <div className="ch-dt-cal">
        <MonthCalendar value={date} today={now.today} min={now.today} max={toISO(toUTC(now.today) + AHEAD_DAYS * DAY)} copy={copy} onSelect={(iso) => value.pickDate(iso, now)} autoFocus />
      </div>
      <div className="ch-dt-side">
        <div className="ch-dt-times">
          <fieldset className="ch-dt-set">
            <legend className="ch-dt-legend">{copy.startTime}</legend>
            <div className="ch-dt-grid">
              {STARTS.map((t) => (
                <button key={t} type="button" disabled={startPast(t)} aria-pressed={t === start} onClick={() => value.pickStart(t)} className="ch-dt-time">{t}</button>
              ))}
            </div>
          </fieldset>
          <fieldset className="ch-dt-set">
            <legend className="ch-dt-legend">{copy.endTime}</legend>
            <div className="ch-dt-grid">
              {ENDS.map((t) => (
                <button key={t} type="button" disabled={(!!start && hourOf(t) <= hourOf(start)) || (!start && startPast(t))} aria-pressed={t === end} onClick={() => value.pickEnd(t)} className="ch-dt-time">{t}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <p role="alert" className="ch-dt-error">{value.error}</p>
        <div className="ch-dt-foot">
          <p className="ch-dt-note">{copy.note}</p>
          <button type="button" onClick={value.clear} className="ch-dt-clear">{copy.clear}</button>
          <button type="button" onClick={onDone} className="ch-dt-done">{copy.done}</button>
        </div>
      </div>
    </>
  );
}

/**
 * Hero Date field: a button that opens one panel on top of the whole search bar (a bottom sheet on touch screens and in small windows) with the
 * month calendar (38.2%) and start/end times (61.8%). Values go to /spaces as date=YYYY-MM-DD, start=HH:00, end=HH:00;
 * all are optional and nothing checks availability yet.
 */
export function HeroDateTime({ value, copy }: { value: DateTime; copy: DateTimeCopy }) {
  const { date, start, end, day, times } = value;
  const noteId = useId();
  const [open, setOpen] = useState<null | { target: HTMLElement; y: number; now: Now }>(null);
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = () => {
    clearTimeout(timer.current);
    setClosing(false);
    // Large screens: inside the search bar, so it stands on the bar's edges. Elsewhere: a sheet on <body>.
    const target = matchMedia(ON_BAR).matches ? trigger.current?.closest("form") : document.body;
    if (!target) return;
    setOpen({ target, y: scrollY, now: tbilisiNow() });
  };
  const hide = (refocus = true) => {
    if (!open || closing) return;
    setClosing(true);
    timer.current = setTimeout(() => { setOpen(null); setClosing(false); }, CLOSE_MS);
    if (refocus) trigger.current?.focus();
  };

  // An outside click, scrolling on into the hero, or a window that asks for the other layout closes and keeps the values.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !trigger.current?.contains(t)) hide(false);
    };
    const layout = matchMedia(ON_BAR);
    const changed = () => hide(false);
    const scrolled = () => { if (Math.abs(scrollY - open.y) > 40) hide(false); };
    document.addEventListener("pointerdown", away);
    addEventListener("scroll", scrolled, { passive: true });
    layout.addEventListener("change", changed);
    return () => {
      document.removeEventListener("pointerdown", away);
      removeEventListener("scroll", scrolled);
      layout.removeEventListener("change", changed);
    };
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  // A click that came too early for React opens the panel now, unless the visitor has moved on.
  useEffect(() => {
    const early = window.dateClick;
    if (!early) return;
    removeEventListener("click", early, true);
    delete window.dateClick;
    // Afterwards: React may still be delivering that same click.
    setTimeout(() => {
      if (early.at != null && Math.abs(scrollY - early.at) <= 40 && trigger.current?.ariaExpanded === "false") trigger.current.click();
    });
  }, []);

  return (
    <div className="ch-field ch-date">
      <InlineScript html={EARLY_CLICK} />
      {/* Once picked, the hours replace the "Date" caption, so neither line truncates in a narrow bar. */}
      <span aria-hidden="true" className="ch-label ch-date-label">{times || copy.label}</span>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!open && !closing}
        aria-label={`${copy.label}: ${day || copy.anyDate}${times ? `, ${times}` : ""}`}
        aria-describedby={noteId}
        onClick={() => (open && !closing ? hide() : show())}
        className="ch-control ch-date-btn"
      >
        {day || copy.anyDate}
      </button>
      <CalendarIcon />
      <span id={noteId} className="sr-only">{copy.note}</span>
      {date && <input type="hidden" name="date" value={date} />}
      {start && <input type="hidden" name="start" value={start} />}
      {end && <input type="hidden" name="end" value={end} />}
      {open && createPortal(
        <>
          {/* The sheet only; on desktop the hero dims through CSS (.ch-finder::before). */}
          {open.target === document.body && <div aria-hidden="true" className="ch-dt-backdrop" data-closing={closing || undefined} />}
          <div
            ref={panel}
            role="dialog"
            aria-modal={open.target === document.body || undefined}
            aria-label={copy.dialog}
            tabIndex={-1}
            className="ch-dt"
            data-closing={closing || undefined}
            onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); hide(); } }}
          >
            <DateTimeChoice value={value} now={open.now} copy={copy} onDone={() => hide()} />
          </div>
        </>,
        open.target,
      )}
    </div>
  );
}
