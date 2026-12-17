"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fmt } from "@/i18n/format";

type Copy = {
  selectDate: string; calendar: string; dateField: string; datePlaceholder: string; prevMonth: string; nextMonth: string;
  invalid: string; noSuchDate: string; past: string; tooFar: string; start: string; duration: string; guests: string;
  hourOne: string; hourMany: string; guestOne: string; guestMany: string; less: string; more: string; total: string;
  request: string; demo: string; chooseTime: string; selection: string; notLive: string; weekdays: string[];
};

interface Props {
  /** Today in Tbilisi (YYYY-MM-DD) and the current Tbilisi hour, from the server. */
  today: string;
  nowHour: number;
  /** Date and guests carried over from the search, already validated on the server. */
  initialDate?: string;
  initialGuests?: number;
  hourlyRate: number;
  minHours: number;
  capacity: number;
  /** e.g. "GEL" or "₾" */
  currency: string;
  days: string[];
  months: string[];
  copy: Copy;
}

// shortcut: fixed demo start times until hosts publish real availability (booking engine, phase 4).
const DEMO_TIMES = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];
const MAX_HOURS = 12;
const DAY = 86_400_000;
const AHEAD_DAYS = 365;

const toUTC = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const toISO = (t: number) => new Date(t).toISOString().slice(0, 10);
const mondayOf = (t: number) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
const ddmmyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;

/** Day-first parse of DD/MM/YY or DD/MM/YYYY ("/", "." or "-"). Returns ISO or an error key. */
export function parseDayFirst(raw: string): { iso: string } | { error: "invalid" | "noSuchDate" } {
  const m = raw.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (!m) return { error: "invalid" };
  const [d, mo] = [+m[1], +m[2]];
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return { error: "noSuchDate" };
  return { iso: toISO(t) };
}

const Minus = () => <svg aria-hidden="true" viewBox="0 0 16 16" className="sd-step-icon" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 8h12" /></svg>;
const Plus = () => <svg aria-hidden="true" viewBox="0 0 16 16" className="sd-step-icon" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 8h12M8 2v12" /></svg>;

function Stepper({ label, value, display, min, max, onChange, copy }: { label: string; value: number; display: string; min: number; max: number; onChange: (v: number) => void; copy: Copy }) {
  return (
    <div role="group" aria-label={label} className="sd-stepper">
      <span className="sd-label">{label}</span>
      <button type="button" aria-label={fmt(copy.less, { what: label })} disabled={value <= min} onClick={() => onChange(value - 1)} className="sd-step"><Minus /></button>
      <output aria-live="polite" className="sd-step-value">{display}</output>
      <button type="button" aria-label={fmt(copy.more, { what: label })} disabled={value >= max} onClick={() => onChange(value + 1)} className="sd-step"><Plus /></button>
    </div>
  );
}

/** Booking controls for one space: real dates and price math, demo times, honest "not live yet" request. */
export function SpaceBooking({ today, nowHour, initialDate, initialGuests, hourlyRate, minHours, capacity, currency, days, months, copy }: Props) {
  const todayT = toUTC(today);
  const lastT = todayT + AHEAD_DAYS * DAY;
  const isPastSlot = (iso: string, t: string) => iso === today && Number(t.slice(0, 2)) <= nowHour;
  // Prefer midday, else the first slot still open that day.
  const firstTime = (iso: string) => DEMO_TIMES.slice(2).find((t) => !isPastSlot(iso, t)) ?? DEMO_TIMES.find((t) => !isPastSlot(iso, t)) ?? null;
  // A valid incoming search date wins; otherwise today, or tomorrow once today's slots have passed.
  const start = initialDate && toUTC(initialDate) >= todayT && toUTC(initialDate) <= lastT ? initialDate : firstTime(today) ? today : toISO(todayT + DAY);

  const [date, setDate] = useState(start);
  const [week, setWeek] = useState(mondayOf(toUTC(start)));
  const [time, setTime] = useState<string | null>(() => firstTime(start));
  const [hours, setHours] = useState(minHours);
  const [guests, setGuests] = useState(Math.min(Math.max(initialGuests ?? 1, 1), capacity));
  const [text, setText] = useState(ddmmyy(start));
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => toUTC(start.slice(0, 8) + "01"));
  const [focusDay, setFocusDay] = useState(start);
  const pop = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const pick = (iso: string) => {
    const t = toUTC(iso);
    if (t < todayT || t > lastT) return;
    setDate(iso);
    setWeek(mondayOf(t));
    setText(ddmmyy(iso));
    setError("");
    setStatus("");
    if (time && isPastSlot(iso, time)) setTime(firstTime(iso));
  };

  const commitText = () => {
    if (!text.trim()) return setText(ddmmyy(date));
    const r = parseDayFirst(text);
    if ("error" in r) return setError(copy[r.error]);
    const t = toUTC(r.iso);
    if (t < todayT) return setError(copy.past);
    if (t > lastT) return setError(copy.tooFar);
    pick(r.iso);
    setMonth(toUTC(r.iso.slice(0, 8) + "01"));
  };

  // Calendar popover: outside click closes; focus lands on the active day.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!pop.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => {
    if (open) grid.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusDay}"]`)?.focus();
  }, [open, focusDay, month]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const openCalendar = () => {
    setMonth(toUTC(date.slice(0, 8) + "01"));
    setFocusDay(date);
    setOpen(true);
  };
  const moveFocus = (iso: string) => {
    const t = Math.min(Math.max(toUTC(iso), todayT), lastT);
    const next = toISO(t);
    setFocusDay(next);
    setMonth(toUTC(next.slice(0, 8) + "01"));
  };
  const gridKeys = (e: KeyboardEvent) => {
    const t = toUTC(focusDay);
    const d = new Date(t);
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) moveFocus(toISO(t + map[e.key] * DAY));
    else if (e.key === "Home") moveFocus(toISO(mondayOf(t)));
    else if (e.key === "End") moveFocus(toISO(mondayOf(t) + 6 * DAY));
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const m = d.getUTCMonth() + (e.key === "PageUp" ? -1 : 1);
      const last = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate();
      moveFocus(toISO(Date.UTC(d.getUTCFullYear(), m, Math.min(d.getUTCDate(), last))));
    } else return;
    e.preventDefault();
  };
  // Day tiles: arrow keys step through dates, crossing into the next or previous week.
  const tileKeys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = toISO(toUTC(date) + step * DAY);
    pick(next);
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.sd-tile[data-iso="${next}"]`)?.focus());
  };

  const monthDate = new Date(month);
  const gridStart = mondayOf(month);
  const cells = Array.from({ length: 42 }, (_, i) => gridStart + i * DAY);
  // Built from the dictionary, not Intl: Node and browsers ship different Georgian locale data (hydration mismatch).
  const longDate = (t: number) => {
    const d = new Date(t);
    return `${copy.weekdays[(d.getUTCDay() + 6) % 7]}, ${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  };
  const hoursText = hours === 1 ? copy.hourOne : fmt(copy.hourMany, { count: hours });
  const guestsText = guests === 1 ? copy.guestOne : fmt(copy.guestMany, { count: guests });
  const tiles = Array.from({ length: 7 }, (_, i) => week + i * DAY);

  const request = () => {
    if (!time) return setStatus(copy.chooseTime);
    const d = new Date(toUTC(date));
    setStatus(`${fmt(copy.selection, { day: days[(d.getUTCDay() + 6) % 7], date: `${d.getUTCDate()} ${months[d.getUTCMonth()]}`, time, hours: hoursText, guests: guestsText })}. ${copy.notLive}`);
  };

  return (
    <div className="sd-book-controls">
      <div className="sd-date-head">
        <p id="sd-date-label" className="sd-label">{copy.selectDate}</p>
        <div className="sd-picker">
          <button ref={trigger} type="button" aria-label={copy.calendar} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? close() : openCalendar())} className="sd-cal-btn">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="sd-cal-icon" fill="none" stroke="currentColor" strokeWidth="1.2">
              <rect x="2" y="3.5" width="16" height="14" /><path d="M2 8h16M6.5 1.5v4M13.5 1.5v4" />
            </svg>
          </button>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label={copy.dateField}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "sd-date-error" : undefined}
            placeholder={copy.datePlaceholder}
            value={text}
            onChange={(e) => { setText(e.target.value); setError(""); }}
            onBlur={commitText}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitText(); } }}
            onClick={() => !open && openCalendar()}
            className="sd-date-input"
          />
          {open && (
            <div ref={pop} role="dialog" aria-modal="false" aria-label={copy.calendar} className="sd-cal" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }}>
              <div className="sd-cal-head">
                <button type="button" aria-label={copy.prevMonth} disabled={month <= toUTC(today.slice(0, 8) + "01")} onClick={() => setMonth(Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() - 1, 1))} className="sd-cal-nav">‹</button>
                <p aria-live="polite" className="sd-cal-title">{months[monthDate.getUTCMonth()]} {monthDate.getUTCFullYear()}</p>
                <button type="button" aria-label={copy.nextMonth} disabled={Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + 1, 1) > lastT} onClick={() => setMonth(Date.UTC(monthDate.getUTCFullYear(), monthDate.getUTCMonth() + 1, 1))} className="sd-cal-nav">›</button>
              </div>
              <div className="sd-cal-week" aria-hidden="true">{days.map((d) => <span key={d}>{d}</span>)}</div>
              <div ref={grid} role="grid" aria-label={`${months[monthDate.getUTCMonth()]} ${monthDate.getUTCFullYear()}`} className="sd-cal-grid" onKeyDown={gridKeys}>
                {cells.map((t) => {
                  const iso = toISO(t);
                  const out = new Date(t).getUTCMonth() !== monthDate.getUTCMonth();
                  const disabled = t < todayT || t > lastT;
                  return (
                    <button
                      key={iso}
                      type="button"
                      role="gridcell"
                      data-iso={iso}
                      tabIndex={iso === focusDay ? 0 : -1}
                      disabled={disabled}
                      aria-selected={iso === date}
                      aria-current={iso === today ? "date" : undefined}
                      aria-label={longDate(t)}
                      onClick={() => { pick(iso); close(); }}
                      className="sd-cal-day"
                      data-out={out || undefined}
                    >
                      {new Date(t).getUTCDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      <p id="sd-date-error" role="alert" className="sd-error">{error}</p>

      <div role="group" aria-labelledby="sd-date-label" className="sd-tiles" onKeyDown={tileKeys}>
        {tiles.map((t) => {
          const iso = toISO(t);
          const d = new Date(t);
          return (
            <button key={iso} type="button" data-iso={iso} disabled={t < todayT || t > lastT} aria-pressed={iso === date} aria-label={longDate(t)} onClick={() => pick(iso)} className="sd-tile">
              <span className="sd-tile-day">{days[(d.getUTCDay() + 6) % 7]}</span>
              <span className="sd-tile-num">{d.getUTCDate()}</span>
            </button>
          );
        })}
      </div>

      <p id="sd-time-label" className="sd-label sd-gap">{copy.start}</p>
      <div role="group" aria-labelledby="sd-time-label" className="sd-times">
        {DEMO_TIMES.map((t) => (
          <button key={t} type="button" disabled={isPastSlot(date, t)} aria-pressed={t === time} onClick={() => { setTime(t); setStatus(""); }} className="sd-time">{t}</button>
        ))}
      </div>

      <div className="sd-steppers">
        <Stepper label={copy.duration} value={hours} display={hoursText} min={minHours} max={MAX_HOURS} onChange={setHours} copy={copy} />
        <Stepper label={copy.guests} value={guests} display={String(guests)} min={1} max={capacity} onChange={setGuests} copy={copy} />
      </div>

      <div className="sd-book-foot">
        <div>
          <p className="sd-label sd-total-label">{copy.total}</p>
          <p className="sd-total" aria-live="polite">{hourlyRate * hours} {currency}</p>
        </div>
        <div className="sd-cta-wrap">
          <button type="button" onClick={request} className="sd-cta">{copy.request}</button>
          <p className="sd-demo">{copy.demo}</p>
        </div>
      </div>
      <p role="status" className="sd-status">{status}</p>
    </div>
  );
}

