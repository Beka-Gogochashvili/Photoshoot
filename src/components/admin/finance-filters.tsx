import Link from "next/link";
import { AdminIcon } from "@/components/admin/icon";
import { withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { financeCopy } from "@/i18n/admin/finance";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { namesOf } from "@/modules/admin/finance";
import type { Params } from "@/modules/admin/finance-query";

const KEYS = ["partner", "space", "customer"] as const;
/** Filters that came with a link and have no field of their own: each says what it is and goes away with one click. `bar`: the dates of the chosen bar. */
export async function LinkedFilters({ path, search, locale, bar }: { path: string; search: Params; locale: Locale; bar?: string }) {
  const [{ col, unknown }, t] = [adminCopy[locale], financeCopy[locale]];
  const used = KEYS.flatMap((key) => { const id = [search[key]].flat()[0]; return id && (key !== "customer" || path === "/admin/bookings") ? [[key, id] as const] : []; });
  const names = used.length ? await namesOf(Object.fromEntries(used)) : null;
  const chips = [
    ...(bar ? [{ key: "bar", name: bar }] : []),
    ...used.map(([key]) => ({ key, name: `${col[key]}: ${(key === "space" ? names?.space?.[locale] || names?.space?.en : names?.[key]) ?? unknown}` })),
  ];
  return chips.map(({ key, name }) => (
    <Link key={key} href={withParams(path, search, { [key]: undefined })} scroll={false} aria-label={fmt(t.removeFilter, { name })} className="adm-btn">{name}<AdminIcon name="close" size={14} /></Link>
  ));
}
