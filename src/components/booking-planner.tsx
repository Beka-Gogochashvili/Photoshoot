"use client";

import { useRef, useState } from "react";
import { CalendarPopover, DAY, mondayOf, MonthCalendar, toISO, toUTC, type CalendarCopy } from "@/components/month-calendar";
import { fmt } from "@/i18n/format";

type Copy = {
  selectDate: string; prevWeek: string; nextWeek: string; days: string[]; months: string[]; times: string;
  duration: string; guests: string; hourOne: string; hourMany: string; less: string; more: string; total: string;
  request: string; hostConfirm: string; demo: string; chooseTime: string; selection: string;
  guestOne: string; guestMany: string; notLive: string;
};

interface Props {
  /** Today in Tbilisi as YYYY-MM-DD, and the current Tbilisi hour (from the server). */
  today: string;
  nowHour: number;
  hourlyRate: number;
  minHours: number;
  capacity: number;
  copy: Copy;
  calendar: CalendarCopy & { open: string };
}

// shortcut: fixed example start times until hosts publish real availability (booking engine, phase 4).
const DEMO_TIMES = ["10:00", "12:00", "14:00", "17:00"];
const MAX_HOURS = 12;
const WEEKS_AHEAD = 8;

function Counter({ label, value, display, min, max, onChange, copy }: { label: string; value: number; display: string; min: number; max: number; onChange: (v: number) => void; copy: Copy }) {
  const btn = "inline-flex size-11 items-center justify-center text-ivory transition-colors hover:text-champagne disabled:cursor-not-allowed disabled:text-ivory/25";
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-2 lg:justify-start lg:gap-6">
      <span className="text-[15px] text-ivory/90 lg:w-28 lg:text-[17px]">{label}</span>
      <span className="flex items-center gap-1 lg:gap-3">
        <button type="button" aria-label={fmt(copy.less, { what: label })} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14" /></svg>
        </button>
        <output aria-live="polite" className="min-w-[4.5rem] text-center text-[16px] tabular-nums lg:text-[18px]">{display}</output>
        <button type="button" aria-label={fmt(copy.more, { what: label })} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14M12 5v14" /></svg>
        </button>
      </span>
    </div>
  );
}

/** Date, time, duration and guests for one space. Price math is real; the request does not book yet. */
export function BookingPlanner({ today, nowHour, hourlyRate, minHours, capacity, copy, calendar }: Props) {
  const todayT = toUTC(today);
  const mondayT = mondayOf(todayT);
  const lastT = mondayT + (WEEKS_AHEAD * 7 + 6) * DAY;
  const [week, setWeek] = useState(0);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<string | null>(null);
  const [hours, setHours] = useState(minHours);
  const [guests, setGuests] = useState(1);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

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

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };
  // Month calendar: jump the week strip to the picked day; time, duration and guests carry on as with a tile.
  const pickFromCalendar = (iso: string) => {
    setWeek(Math.round((mondayOf(toUTC(iso)) - mondayT) / (7 * DAY)));
    pickDate(iso);
    close();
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
    `border transition-colors disabled:cursor-not-allowed disabled:border-ivory/8 disabled:bg-transparent disabled:text-ivory/30 ${
      selected ? "border-ivory bg-ivory text-coal" : "border-champagne/30 bg-coal/50 text-ivory hover:border-champagne/80"
    }`;

  return (
    <div className="on-dark">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 className="font-editorial text-[22px] lg:text-[32px]">{copy.selectDate}</h3>
        <div className="flex w-full items-center justify-center gap-4 sm:w-auto lg:gap-6">
          <button type="button" aria-label={copy.prevWeek} disabled={week === 0} onClick={() => setWeek(week - 1)} className="inline-flex size-11 items-center justify-center transition-colors hover:text-champagne disabled:text-ivory/30">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 rotate-180" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
          <div className="relative">
            <button
              ref={trigger}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-label={`${copy.months[mid.getUTCMonth()]} ${mid.getUTCFullYear()}. ${calendar.open}`}
              onClick={() => (open ? close() : setOpen(true))}
              className="plan-month inline-flex min-h-11 min-w-36 items-center justify-center gap-2.5 font-editorial text-[20px] transition-colors hover:text-champagne aria-expanded:text-champagne lg:text-[24px]"
            >
              <span aria-live="polite">{copy.months[mid.getUTCMonth()]} {mid.getUTCFullYear()}</span>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 shrink-0 lg:size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="2" y="3.5" width="16" height="14" /><path d="M2 8h16M6.5 1.5v4M13.5 1.5v4" />
              </svg>
            </button>
            <CalendarPopover open={open} onClose={close} trigger={trigger} label={calendar.open} className="plan-cal">
              <MonthCalendar value={date} today={today} min={today} max={toISO(lastT)} copy={calendar} onSelect={pickFromCalendar} autoFocus />
            </CalendarPopover>
          </div>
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
              <span className="text-[11px] uppercase tracking-[0.08em] lg:text-[12px]">{copy.days[i]}</span>
              <span className="font-editorial text-[22px] leading-tight tabular-nums lg:text-[32px]">{d.getUTCDate()}</span>
            </button>
          );
        })}
      </div>

      <h3 className="mt-6 font-editorial text-[22px] lg:mt-8 lg:text-[32px]">{copy.times}</h3>
      <div role="group" aria-label={copy.times} className="mt-3 grid grid-cols-4 gap-2 lg:mt-4 lg:gap-5">
        {DEMO_TIMES.map((t) => (
          <button key={t} type="button" disabled={isPastSlot(t)} aria-pressed={t === time} onClick={() => { setTime(t); setStatus(""); }} className={`${tile(t === time)} min-h-11 text-[15px] tabular-nums lg:min-h-[56px] lg:text-[18px]`}>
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
            <span className="text-[15px] text-ivory/90 lg:text-[17px]">{copy.total}</span>
            <span className="font-editorial text-[38px] leading-none tabular-nums lg:text-[60px]">{hourlyRate * hours} ₾</span>
          </p>
          <p className="ed-note mt-2 hidden text-ivory/85 lg:block">{copy.hostConfirm}</p>
        </div>
        <div className="mt-5 lg:mt-0 lg:w-[19rem]">
          <button type="button" onClick={request} className="inline-flex min-h-14 w-full items-center justify-center gap-4 border border-ivory text-[16px] font-medium transition-colors hover:bg-ivory hover:text-coal lg:min-h-[58px] lg:text-[17px]">
            {copy.request}
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
          </button>
          <p className="ed-note mt-3 text-center text-ivory/85 lg:hidden">{copy.hostConfirm}</p>
        </div>
      </div>
      <p role="status" className="mt-4 min-h-5 text-sm text-champagne">{status}</p>
      <p className="mt-1 text-xs text-ivory/70">{copy.demo}</p>
    </div>
  );
}
