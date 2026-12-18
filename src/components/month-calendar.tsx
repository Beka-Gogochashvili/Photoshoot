"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";

/** Shared FrameSpot month calendar: hero search, home booking planner and listing booking all use this one. */

export const DAY = 86_400_000;
export const toUTC = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const toISO = (t: number) => new Date(t).toISOString().slice(0, 10);
export const mondayOf = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
const firstOf = (t: number) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };

/** Today (YYYY-MM-DD) and the current hour in Tbilisi, whatever the device's time zone. */
export function tbilisiNow() {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tbilisi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return { today: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export type CalendarCopy = {
  prevMonth: string; nextMonth: string; prevYear: string; nextYear: string; chooseMonth: string;
  /** Full month names, January first. */ months: string[];
  /** Short weekday names, Monday first. */ days: string[];
  /** Full weekday names, Monday first (for screen readers). */ weekdays: string[];
};

const Chevron = ({ flip = false }: { flip?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 8 14" className={flip ? "-scale-x-100" : undefined} fill="none" stroke="currentColor" strokeWidth="1.3">
    <path d="M7 1 1 7l6 6" />
  </svg>
);

/**
 * One month of days (Monday first) with month and year navigation. Dates before `min` or after `max` are disabled.
 * Arrow keys, Home/End and PageUp/PageDown move between days; the title switches to a month-and-year view.
 */
export function MonthCalendar({ value, today, min, max, copy, onSelect, autoFocus = false }: {
  value: string | null; today: string; min: string; max: string; copy: CalendarCopy;
  onSelect: (iso: string) => void; autoFocus?: boolean;
}) {
  const minT = toUTC(min);
  const maxT = toUTC(max);
  const start = value && toUTC(value) >= minT && toUTC(value) <= maxT ? value : min;
  const [month, setMonth] = useState(() => firstOf(toUTC(start)));
  const [focusDay, setFocusDay] = useState(start);
  const [view, setView] = useState<"days" | "months">("days");
  const grid = useRef<HTMLDivElement>(null);
  // Move DOM focus only after keyboard navigation (or on open), never after a mouse click on the month arrows.
  const wantFocus = useRef(autoFocus);

  useEffect(() => {
    if (!wantFocus.current || view !== "days") return;
    wantFocus.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusDay}"]`)?.focus();
  }, [focusDay, month, view]);

  const m = new Date(month);
  const canPrev = month > firstOf(minT);
  const canNext = Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1) <= maxT;
  const shiftMonth = (by: number) => setMonth(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + by, 1));

  const moveFocus = (t: number) => {
    const next = toISO(Math.min(Math.max(t, minT), maxT));
    wantFocus.current = true;
    setFocusDay(next);
    setMonth(firstOf(toUTC(next)));
  };
  const gridKeys = (e: KeyboardEvent) => {
    const t = toUTC(focusDay);
    const d = new Date(t);
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) moveFocus(t + map[e.key] * DAY);
    else if (e.key === "Home") moveFocus(mondayOf(t));
    else if (e.key === "End") moveFocus(mondayOf(t) + 6 * DAY);
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const mo = d.getUTCMonth() + (e.key === "PageUp" ? -1 : 1) + (e.shiftKey ? (e.key === "PageUp" ? -11 : 11) : 0);
      const last = new Date(Date.UTC(d.getUTCFullYear(), mo + 1, 0)).getUTCDate();
      moveFocus(Date.UTC(d.getUTCFullYear(), mo, Math.min(d.getUTCDate(), last)));
    } else return;
    e.preventDefault();
  };

  const longDate = (t: number) => {
    const d = new Date(t);
    return `${copy.weekdays[(d.getUTCDay() + 6) % 7]}, ${d.getUTCDate()} ${copy.months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  };
  const title = `${copy.months[m.getUTCMonth()]} ${m.getUTCFullYear()}`;

  if (view === "months") {
    const year = m.getUTCFullYear();
    return (
      <div className="mc">
        <div className="mc-head">
          <button type="button" aria-label={copy.prevYear} disabled={year <= new Date(minT).getUTCFullYear()} onClick={() => shiftMonth(-12)} className="mc-nav"><Chevron /></button>
          <button type="button" onClick={() => setView("days")} aria-label={copy.chooseMonth} className="mc-title" aria-live="polite">{year}</button>
          <button type="button" aria-label={copy.nextYear} disabled={year >= new Date(maxT).getUTCFullYear()} onClick={() => shiftMonth(12)} className="mc-nav"><Chevron flip /></button>
        </div>
        <div className="mc-months">
          {copy.months.map((name, i) => {
            const first = Date.UTC(year, i, 1);
            const off = Date.UTC(year, i + 1, 0) < minT || first > maxT;
            return (
              <button
                key={name}
                type="button"
                disabled={off}
                aria-pressed={first === month}
                onClick={() => {
                  setMonth(first);
                  wantFocus.current = true;
                  setFocusDay(toISO(Math.min(Math.max(first, minT), maxT)));
                  setView("days");
                }}
                className="mc-month"
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const cells = Array.from({ length: 42 }, (_, i) => mondayOf(month) + i * DAY);
  return (
    <div className="mc">
      <div className="mc-head">
        <button type="button" aria-label={copy.prevMonth} disabled={!canPrev} onClick={() => shiftMonth(-1)} className="mc-nav"><Chevron /></button>
        <button type="button" onClick={() => setView("months")} aria-label={`${title}. ${copy.chooseMonth}`} className="mc-title">
          <span aria-live="polite">{title}</span>
          <svg aria-hidden="true" viewBox="0 0 10 6" className="mc-caret" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="m1 1 4 4 4-4" /></svg>
        </button>
        <button type="button" aria-label={copy.nextMonth} disabled={!canNext} onClick={() => shiftMonth(1)} className="mc-nav"><Chevron flip /></button>
      </div>
      <div className="mc-week" aria-hidden="true">{copy.days.map((d) => <span key={d}>{d}</span>)}</div>
      <div ref={grid} role="grid" aria-label={title} className="mc-grid" onKeyDown={gridKeys}>
        {cells.map((t) => {
          const iso = toISO(t);
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              data-iso={iso}
              data-out={new Date(t).getUTCMonth() !== m.getUTCMonth() || undefined}
              tabIndex={iso === focusDay ? 0 : -1}
              disabled={t < minT || t > maxT}
              aria-selected={iso === value}
              aria-current={iso === today ? "date" : undefined}
              aria-label={longDate(t)}
              onClick={() => { setFocusDay(iso); onSelect(iso); }}
              className="mc-day"
            >
              {new Date(t).getUTCDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Popover that holds a MonthCalendar under a trigger (booking sections). Closes on outside click (focus stays where
 * the user clicked) and on Escape (focus returns to the trigger); stays mounted 200ms so it can fade out.
 */
export function CalendarPopover({ open, onClose, trigger, label, className = "", children }: {
  open: boolean; onClose: (refocus: boolean) => void; trigger: RefObject<HTMLElement | null>; label: string; className?: string; children: ReactNode;
}) {
  const pop = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open || !shown) return;
    const id = setTimeout(() => setShown(false), 200);
    return () => clearTimeout(id);
  }, [open, shown]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !trigger.current?.contains(t)) onClose(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, onClose, trigger]);
  if (!shown) return null;
  return (
    <div
      ref={pop}
      role="dialog"
      aria-label={label}
      className={`sd-cal ${className}`}
      data-closing={!open || undefined}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(true); } }}
    >
      {children}
    </div>
  );
}
