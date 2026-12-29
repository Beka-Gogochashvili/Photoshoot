import type { Locale } from "@/i18n/config";
import type { CollectionName, ListQuery, Row } from "@/modules/admin/collections";

// Pure helpers of the admin pages, shared by server and client components.

/** ISO date as "2026-12-31T21:30" in Tbilisi (UTC+4 all year). */
export const toLocalInput = (iso: string) => new Date(Date.parse(iso) + 4 * 3_600_000).toISOString().slice(0, 16);

export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(language[locale], { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tbilisi" }).format(new Date(iso));

const language = { ka: "ka-GE", en: "en-GB" } as const;
/** "29 Dec" in Tbilisi, with the year when `year` is set. */
export const formatDayMonth = (iso: string | Date, locale: Locale, year = false) =>
  new Intl.DateTimeFormat(language[locale], { day: "numeric", month: "short", ...(year && { year: "numeric" }), timeZone: "Asia/Tbilisi" }).format(new Date(iso));
export const formatTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(language[locale], { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tbilisi" }).format(new Date(iso));

/** Whole tetri as lari: "₾1,234.50". null is a sum nobody recorded: "—", never "₾0". */
export function money(tetri: number | null) {
  if (tetri === null) return "—";
  const [lari, rest] = [Math.trunc(tetri / 100), Math.abs(tetri % 100)];
  return `${tetri < 0 ? "−" : ""}₾${Math.abs(lari).toLocaleString("en-US")}${rest ? `.${String(rest).padStart(2, "0")}` : ""}`;
}

export const isPast = (iso: string) => Date.parse(iso) < Date.now();

/** One language of a LocalizedText stored as JSON text. Anything else comes back as it is: documents may be edited by hand. */
export function localText(json: string, locale: Locale): string {
  try {
    const text = JSON.parse(json);
    const found = text?.[locale] || text?.en || text?.ka;
    return typeof found === "string" ? found : json;
  } catch {
    return json;
  }
}

/** Both languages of a LocalizedText stored as JSON text, or null for any other shape. */
export function localized(json: string): { en: string; ka: string } | null {
  try {
    const text = JSON.parse(json);
    return typeof text?.en === "string" && typeof text.ka === "string" && Object.keys(text).length === 2 ? text : null;
  } catch {
    return null;
  }
}

/** "2026-12-31" as 31/12/2026. */
export const formatDay = (day: string) => day.split("-").reverse().join("/");

const match = (text: string, names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(text))?.[1];
/** "Chrome, Windows" from a browser's user agent. The text itself when it isn't a known browser. */
export function browserName(agent: string) {
  const browser = match(agent, [[/Edg/, "Edge"], [/OPR\//, "Opera"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]); // most of them also say "Chrome" and "Safari"
  const system = match(agent, [[/iPhone|iPad/, "iOS"], [/Android/, "Android"], [/Windows/, "Windows"], [/Macintosh/, "macOS"], [/Linux/, "Linux"]]);
  return browser ? [browser, system].filter(Boolean).join(", ") : agent;
}

/** What to call a document in headings, link names and questions. */
export const rowName = (row: Row, locale: Locale) =>
  typeof row.title === "string" ? localText(row.title, locale) : String(row.email || row.identifier || row.slug || row.id);

/** Why a document can't be edited, as a key of the dictionary's `readOnly`. */
export const readOnlyReason = (name: CollectionName, row: Row) =>
  name === "session" || name === "verification" ? "session" : name === "account" && row.providerId !== "credential" ? "account" : name === "shootPhotos" && row.status === "rejected" && !row.decidedAt ? "shootPhotos" : undefined;

/** Address of a table. `open`: the record shown beside it. */
export function tableHref(name: CollectionName, { filters, sort, dir, page = 1 }: Partial<ListQuery>, open?: string) {
  const params = new URLSearchParams(filters);
  if (sort) params.set("sort", sort);
  if (dir) params.set("dir", dir);
  if (page > 1) params.set("page", String(page));
  if (open) params.set("open", open);
  return `/admin/${name}${params.size ? `?${params}` : ""}`;
}
