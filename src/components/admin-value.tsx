import Link from "next/link";
import { formatDate, linkClass, localText } from "@/app/admin/format";
import type { I18n } from "@/lib/locale";
import type { Field, Row } from "@/modules/admin/collections";

/** One value of a document. In a table long text is cut, with all of it in `title`; `full` shows everything. */
export function AdminValue({ field, value, i18n: { locale, copy: { admin: copy } }, full }: { field: Field; value: Row[string] | undefined; i18n: I18n; full?: boolean }) {
  if (field.kind === "secret") return <span className="text-fg-muted">{copy.neverShown}</span>;
  if (value === null || value === undefined || value === "") return <span className="text-fg-muted">—</span>;
  if (field.kind === "boolean") return value ? copy.yes : copy.no;
  const raw = String(value);
  if (field.kind === "date") return <time dateTime={raw}>{formatDate(raw, locale)}</time>;
  if (field.kind === "select") return (copy.values as Record<string, string>)[raw] ?? raw;
  if (field.name === "userId") return <Link href={`/admin/user/${raw}`} className={linkClass}>{raw}</Link>;
  if (full) return <span className={field.kind === "json" ? "font-mono text-sm whitespace-pre-wrap" : undefined}>{raw}</span>;
  const text = field.kind === "json" ? localText(raw, locale) : raw;
  return <span title={text} className="block max-w-[28ch] truncate">{text}</span>;
}
