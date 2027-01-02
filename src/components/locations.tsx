import { countries, districts, spaceTypes, styles } from "@/modules/taxonomy/data";

/** "14 February", from the site's own month names: browsers don't all know the Georgian ones. */
export const dayName = (iso: string, months: string[]) => `${+iso.slice(8, 10)} ${months[+iso.slice(5, 7) - 1]}`;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

/** Search params for /spaces (and the home search, which submits there): style, type, district, guests, date. */
export function readSearch(params: Params) {
  const guests = Number(one(params.guests));
  const hour = (v: string | undefined) => (/^([01]\d|2[0-3]):00$/.test(v ?? "") ? v : undefined);
  const start = hour(one(params.start));
  let end = hour(one(params.end));
  if (start && end && end <= start) end = undefined;
  return {
    style: styles.some((s) => s.slug === one(params.style)) ? one(params.style) : undefined,
    type: spaceTypes.some((t) => t.slug === one(params.type)) ? one(params.type) : undefined,
    // A Tbilisi district, or a country for the demo listings; /spaces drops one its current listings don't use.
    district: [...districts, ...countries].some((d) => d.slug === one(params.district)) ? one(params.district) : undefined,
    guests: Number.isInteger(guests) && guests > 0 ? guests : undefined,
    // Kept in the URL for booking; does not filter until availability exists.
    date: /^\d{4}-\d{2}-\d{2}$/.test(one(params.date) ?? "") ? one(params.date) : undefined,
    // Start and end hour (HH:00, 24-hour), kept like the date; no availability filtering yet.
    start,
    end,
  };
}
export type Search = ReturnType<typeof readSearch>;
