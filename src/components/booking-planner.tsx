"use client";

import { useState } from "react";
import { fmt } from "@/i18n/format";

type Copy = {
  selectDate: string; prevWeek: string; nextWeek: string; days: string[]; months: string[]; times: string;
  duration: string; guests: string; hourOne: string; hourMany: string; less: string; more: string; total: string;
  request: string; hostConfirm: string; instantConfirm: string; demo: string; chooseTime: string; selection: string;
  guestOne: string; guestMany: string; notLive: string;
};

interface Props {
  /** Today in Tbilisi as YYYY-MM-DD, and the current Tbilisi hour (from the server). */
  today: string;
  nowHour: number;
  hourlyRate: number;
  minHours: number;
  capacity: number;
  bookingMode: "instant" | "request";
  copy: Copy;
}

// shortcut: fixed example start times until hosts publish real availability (booking engine, phase 4).
const DEMO_TIMES = ["10:00", "12:00", "14:00", "17:00"];
const MAX_HOURS = 12;
const WEEKS_AHEAD = 8;
const DAY = 86_400_000;

const toUTC = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const toISO = (t: number) => new Date(t).toISOString().slice(0, 10);

function Counter({ label, value, display, min, max, onChange, copy }: { label: string; value: number; display: string; min: number; max: number; onChange: (v: number) => void; copy: Copy }) {
  const btn = "inline-flex size-11 items-center justify-center text-ivory transition-colors hover:text-champagne disabled:cursor-not-allowed disabled:text-ivory/30";
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-2 lg:justify-start lg:gap-6">
      <span className="font-editorial text-[19px] lg:w-32 lg:text-[24px]">{label}</span>
      <span className="flex items-center gap-1 lg:gap-3">
        <button type="button" aria-label={fmt(copy.less, { what: label })} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14" /></svg>
        </button>
        <output aria-live="polite" className="min-w-[4.5rem] text-center font-editorial text-[19px] tabular-nums lg:text-[24px]">{display}</output>
        <button type="button" aria-label={fmt(copy.more, { what: label })} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14M12 5v14" /></svg>
        </button>
      </span>
    </div>
  );
}

/** Date, time, duration and guests for one space. Price math is real; the request does not book yet. */
export function BookingPlanner({ today, nowHour, hourlyRate, minHours, capacity, bookingMode, copy }: Props) {
  const todayT = toUTC(today);
  const mondayT = todayT - ((new Date(todayT).getUTCDay() + 6) % 7) * DAY;
  const [week, setWeek] = useState(0);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<string | null>(null);
  const [hours, setHours] = useState(minHours);
  const [guests, setGuests] = useState(1);
  const [status, setStatus] = useState("");

  const days = Array.from({ length: 7 }, (_, i) => mondayT + (week * 7 + i) * DAY);
  const mid = new Date(days[3]);
  const isPastSlot = (t: string) => date === today && Number(t.slice(0, 2)) <= nowHour;
  const hoursText = hours === 1 ? copy.hourOne : fmt(copy.hourMany, { count: hours });
  const guestsText = guests === 1 ? copy.guestOne : fmt(copy.guestMany, { count: guests });

  const pickDate = (iso: string) => {
    setDate(iso);
    setStatus("");
    if (time && iso === today && Number(time.slice(0, 2)) <= nowHour) setTime(null);
  };

  const request = () => {
    if (!time) return setStatus(copy.chooseTime);
    const d = new Date(toUTC(date));
    const summary = fmt(copy.selection, {
      day: copy.days[(d.getUTCDay() + 6) % 7],
      date: `${d.getUTCDate()} ${copy.months[d.getUTCMonth()]}`,
      time,
      hours: hoursText,
      guests: guestsText,
    });
    setStatus(`${summary}. ${copy.notLive}`);
  };

  const tile = (selected: boolean) =>
    `border transition-colors disabled:cursor-not-allowed disabled:border-ivory/10 disabled:bg-transparent disabled:text-ivory/30 disabled:line-through ${
      selected ? "border-ivory bg-ivory text-coal" : "border-ivory/25 bg-coal/45 text-ivory hover:border-ivory/70"
    }`;

  return (
    <div className="on-dark">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 className="font-editorial text-[22px] lg:text-[32px]">{copy.selectDate}</h3>
        <div className="flex w-full items-center justify-center gap-4 sm:w-auto lg:gap-6">
          <button type="button" aria-label={copy.prevWeek} disabled={week === 0} onClick={() => setWeek(week - 1)} className="inline-flex size-11 items-center justify-center transition-colors hover:text-champagne disabled:text-ivory/30">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 rotate-180" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
          <p aria-live="polite" className="min-w-36 text-center font-editorial text-[20px] lg:text-[24px]">
            {copy.months[mid.getUTCMonth()]} {mid.getUTCFullYear()}
          </p>
          <button type="button" aria-label={copy.nextWeek} disabled={week >= WEEKS_AHEAD} onClick={() => setWeek(week + 1)} className="inline-flex size-11 items-center justify-center transition-colors hover:text-champagne disabled:text-ivory/30">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>

      <div role="group" aria-label={copy.selectDate} className="mt-3 grid grid-cols-7 gap-1.5 lg:mt-4 lg:gap-2.5">
        {days.map((t, i) => {
          const iso = toISO(t);
          const d = new Date(t);
          return (
            <button key={iso} type="button" disabled={t < todayT} aria-pressed={iso === date} onClick={() => pickDate(iso)} className={`${tile(iso === date)} flex min-h-15 flex-col items-center justify-center lg:min-h-[100px]`}>
              <span className="text-[11px] uppercase tracking-wide lg:text-[13px]">{copy.days[i]}</span>
              <span className="font-editorial text-[22px] leading-tight tabular-nums lg:text-[32px]">{d.getUTCDate()}</span>
            </button>
          );
        })}
      </div>

      <h3 className="mt-6 font-editorial text-[22px] lg:mt-8 lg:text-[32px]">{copy.times}</h3>
      <div role="group" aria-label={copy.times} className="mt-3 grid grid-cols-4 gap-2 lg:mt-4 lg:gap-5">
        {DEMO_TIMES.map((t) => (
          <button key={t} type="button" disabled={isPastSlot(t)} aria-pressed={t === time} onClick={() => { setTime(t); setStatus(""); }} className={`${tile(t === time)} min-h-11 font-editorial text-[19px] tabular-nums lg:min-h-[59px] lg:text-[24px]`}>
            {t}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between lg:mt-7">
        <Counter label={copy.duration} value={hours} display={hoursText} min={minHours} max={MAX_HOURS} onChange={setHours} copy={copy} />
        <Counter label={copy.guests} value={guests} display={String(guests)} min={1} max={capacity} onChange={setGuests} copy={copy} />
      </div>

      <div className="mt-5 border-t border-ivory/30 pt-5 lg:mt-7 lg:flex lg:items-start lg:justify-between lg:pt-7">
        <div>
          <p className="flex items-baseline justify-between gap-10 lg:justify-start">
            <span className="font-editorial text-[20px] lg:text-[28px]">{copy.total}</span>
            <span className="font-editorial text-[38px] leading-none tabular-nums lg:text-[60px]">{hourlyRate * hours} ₾</span>
          </p>
          <p className="mt-2 hidden font-editorial text-[18px] italic text-ivory/85 lg:block">{bookingMode === "request" ? copy.hostConfirm : copy.instantConfirm}</p>
        </div>
        <div className="mt-5 lg:mt-0 lg:w-[19rem]">
          <button type="button" onClick={request} className="inline-flex min-h-14 w-full items-center justify-center gap-4 border border-ivory font-editorial text-[21px] transition-colors hover:bg-ivory hover:text-coal lg:min-h-[60px]">
            {copy.request}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
          <p className="mt-3 text-center font-editorial text-[18px] italic text-ivory/85 lg:hidden">{bookingMode === "request" ? copy.hostConfirm : copy.instantConfirm}</p>
        </div>
      </div>
      <p role="status" className="mt-4 min-h-5 text-sm text-champagne">{status}</p>
      <p className="mt-1 text-xs text-ivory/70">{copy.demo}</p>
    </div>
  );
}
