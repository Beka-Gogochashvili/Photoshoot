import type { Locale } from "@/i18n/config";
import type { CollectionName, ListQuery, Row } from "@/modules/admin/collections";

// Pure helpers of the admin pages, shared by server and client components.

export const inputClass =
  "mt-1.5 block min-h-12 w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 text-base text-fg outline-none transition-colors focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent aria-invalid:border-accent";
export const linkClass = "inline-flex min-h-11 items-center text-accent underline underline-offset-4 transition-colors hover:text-fg";

/** ISO date to a datetime-local value in Tbilisi time (UTC+4 all year). */
export const toLocalInput = (iso: string) => new Date(Date.parse(iso) + 4 * 3_600_000).toISOString().slice(0, 16);

export const formatDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tbilisi" }).format(new Date(iso));

export function formatBytes(bytes: number, locale: Locale) {
  const step = bytes < 1024 ? 0 : bytes < 1024 ** 2 ? 1 : 2;
  return new Intl.NumberFormat(locale, { style: "unit", unit: ["byte", "kilobyte", "megabyte"][step], maximumFractionDigits: 1 }).format(bytes / 1024 ** step);
}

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

/** What to call a document in headings, link names and questions. */
export const rowName = (row: Row, locale: Locale) =>
  typeof row.title === "string" ? localText(row.title, locale) : String(row.email || row.identifier || row.slug || row.id);

/** Why a document can't be edited, as a key of the dictionary's `readOnly`. */
export const readOnlyReason = (name: CollectionName, row: Row) =>
  name === "account" && row.providerId !== "credential" ? "account" : name === "shootPhotos" && row.status === "rejected" ? "shootPhotos" : undefined;

export function tableHref(name: CollectionName, { filters, sort, dir, page = 1 }: Partial<ListQuery>) {
  const params = new URLSearchParams(filters);
  if (sort) params.set("sort", sort);
  if (dir) params.set("dir", dir);
  if (page > 1) params.set("page", String(page));
  return `/admin/${name}${params.size ? `?${params}` : ""}`;
}
