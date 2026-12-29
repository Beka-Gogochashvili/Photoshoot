import type { Range } from "./ledger";

/** Periods of the panel, in Tbilisi days (UTC+4 all year). Pure. */
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const OFFSET = 4 * HOUR;
export const PERIODS = ["today", "7", "30", "90", "month", "previous", "custom"] as const;
export type PeriodKey = (typeof PERIODS)[number];
export interface Period extends Range { key: PeriodKey; first: string; last: string } // first and last day, "YYYY-MM-DD"

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => [v].flat()[0] ?? "";
export const dayOf = (at: Date) => new Date(at.getTime() + OFFSET).toISOString().slice(0, 10);
/** Midnight in Tbilisi, or null for anything that isn't a real day. */
export function startOf(day: string) {
  const at = new Date(`${day}T00:00:00Z`);
  return /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day) ? new Date(at.getTime() - OFFSET) : null;
}

/** `?period=30`, or `?period=custom&from=…&to=…` (both days included, at most 366). Anything else is the last 30 days. */
export function parsePeriod(params: Params, now: Date): Period {
  const today = startOf(dayOf(now))!;
  const make = (key: PeriodKey, from: Date, to: Date): Period => ({ key, from, to, first: dayOf(from), last: dayOf(new Date(to.getTime() - 1)) });
  const tomorrow = new Date(today.getTime() + DAY);
  const key = one(params.period);
  const [year, month] = dayOf(now).split("-").map(Number);
  const monthStart = (m: number) => new Date(Date.UTC(year, m, 1) - OFFSET);
  if (key === "today") return make(key, today, tomorrow);
  if (key === "month") return make(key, monthStart(month - 1), tomorrow);
  if (key === "previous") return make(key, monthStart(month - 2), monthStart(month - 1));
  if (key === "custom") {
    const [from, last] = [startOf(one(params.from)), startOf(one(params.to))];
    if (from && last && from <= last && last.getTime() - from.getTime() < 366 * DAY) return make(key, from, new Date(last.getTime() + DAY));
  }
  const days = key === "7" || key === "90" ? key : "30";
  return make(days, new Date(tomorrow.getTime() - Number(days) * DAY), tomorrow);
}

/** The bars of the chart: 5 to 12 equal parts of the period, the last one possibly shorter. */
export function bucketsOf({ from, to }: Range): Range[] {
  const days = Math.round((to.getTime() - from.getTime()) / DAY);
  const step = days <= 1 ? 4 * HOUR : (days <= 12 ? 1 : days <= 60 ? 5 : days <= 100 ? 10 : Math.ceil(days / 12)) * DAY;
  const parts: Range[] = [];
  for (let at = from.getTime(); at < to.getTime(); at += step) parts.push({ from: new Date(at), to: new Date(Math.min(at + step, to.getTime())) });
  return parts;
}

/** The period as URL parameters, to carry it from page to page. The default leaves none. */
export const periodParams = (p: Period): Record<string, string> => (p.key === "30" ? {} : p.key === "custom" ? { period: p.key, from: p.first, to: p.last } : { period: p.key });
