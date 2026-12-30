import Link from "next/link";
import { browserName, formatDate, isPast, localText, localized } from "@/app/admin/format";
import type { I18n } from "@/lib/locale";
import type { Field, Row } from "@/modules/admin/collections";
import { term } from "@/modules/taxonomy/data";

const tones: Record<string, string> = { pending: "wait", approved: "ok", rejected: "bad" };

/** Fields that hold words of the taxonomy: people see the label, not the stored word. */
const words = ["type", "district", "styles", "amenities"];

/** One value of a document. In a table long text is cut, with all of it in `title`; `full` shows everything. `people`: emails by user id. */
export function AdminValue({ field, value, i18n: { locale, copy: { admin: copy } }, people = {}, full }: { field: Field; value: Row[string] | undefined; i18n: I18n; people?: Record<string, string>; full?: boolean }) {
  if (field.kind === "secret") return <span className="adm-muted">{copy.neverShown}</span>;
  if (value === null || value === undefined || value === "") return <span className="adm-muted">—</span>;
  if (field.kind === "boolean") return value ? copy.yes : <span className="adm-muted">{copy.no}</span>;
  const raw = String(value);
  if (field.kind === "date") {
    const over = field.name === "expiresAt" && isPast(raw);
    return <time dateTime={raw} className={over ? "adm-muted" : undefined}>{over && `${copy.expired}: `}{formatDate(raw, locale)}</time>;
  }
  if (field.kind === "select") {
    const label = (copy.values as Record<string, string>)[raw] ?? raw;
    return field.name === "status" ? <span className="adm-status" data-tone={tones[raw]}>{label}</span> : label;
  }
  if (field.name === "userId") return <Link href={`/admin/user/${raw}`} title={raw} className="adm-jump">{people[raw] ?? raw}</Link>;
  if (words.includes(field.name)) return raw.split(", ").map((w) => term(w)?.label[locale] ?? w).join(", ");
  if (full) {
    const both = field.kind === "json" && localized(raw);
    if (both) return <><p lang="ka">{both.ka}</p><p lang="en" className="adm-muted">{both.en}</p></>;
    return field.kind === "json" ? <pre>{raw}</pre> : raw;
  }
  const text = field.kind === "json" ? localText(raw, locale) : field.name === "userAgent" ? browserName(raw) : raw;
  return <span title={field.name === "userAgent" ? raw : text} className="adm-cut">{text}</span>;
}
