"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type ComponentProps } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { formatDay, tableHref } from "@/app/admin/format";
import type en from "@/i18n/dictionaries/en.json";
import { fmt } from "@/i18n/format";
import { fieldsOf, type CollectionName, type Field, type ListQuery } from "@/modules/admin/collections";

/** The tables behind the generic page. Spaces and shoot photos have pages of their own. */
export type AccessName = Exclude<CollectionName, "spaces" | "shootPhotos">;

/** The filters that are always in sight; the others wait behind "More filters". */
const QUICK: Record<AccessName, readonly string[]> = {
  user: ["name", "email", "role", "emailVerified"],
  session: ["userAgent", "ipAddress"],
  account: ["providerId"],
  verification: ["identifier"],
};

/** The filters of one table: a GET form, so a result can be linked to and it works without JavaScript. Lists apply at once, text after a short pause or on Enter. `people`: names by user id, for the filter other pages link to. `verification`: a short name for "email verified". */
export function AdminFilters({ name, query, copy, people, verification }: { name: AccessName; query: ListQuery; copy: (typeof en)["admin"]; people: Record<string, string>; verification: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, start] = useTransition();
  const { filters, dir } = query;
  const sort = query.sort === "id" ? "createdAt" : query.sort; // IDs run in the order of creation
  const labels: Record<string, string> = { ...copy.fields, emailVerified: verification };
  const values = copy.values as Record<string, string>;
  /** What a list offers, as value and label. Undefined for a field that is typed. */
  const optionsOf = (f: Field): string[][] | undefined =>
    f.kind === "boolean" ? [["true", copy.yes], ["false", copy.no]]
    : f.kind === "select" ? (f.options ?? []).map((o) => [o, values[o]])
    : undefined;
  const fields = fieldsOf(name).filter((f) => f.filter);
  const quick = QUICK[name].flatMap((key) => fields.find((f) => f.name === key) ?? []);
  const more = fields.filter((f) => !quick.includes(f));

  // The fields follow the address: "Clear", a removed filter and Back change it without a page load.
  const current = JSON.stringify({ ...filters, sort, dir });
  useEffect(() => {
    const now: ListQuery["filters"] = JSON.parse(current);
    for (const el of form.current?.elements ?? []) {
      if (el === document.activeElement) continue; // someone may still be typing
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.value = now[el.name] ?? "";
    }
  }, [current]);
  useEffect(() => () => clearTimeout(pause.current), []);

  const apply = () => {
    clearTimeout(pause.current);
    const typed: ListQuery["filters"] = {};
    for (const [key, value] of new FormData(form.current!)) if (typeof value === "string" && value.trim()) typed[key] = value.trim();
    const { sort, dir, ...filters } = typed;
    form.current?.querySelector("details")?.removeAttribute("open");
    start(() => router.push(tableHref(name, { filters, sort, dir: dir === "asc" ? "asc" : "desc" }), { scroll: false }));
  };
  const applySoon = () => {
    clearTimeout(pause.current);
    pause.current = setTimeout(apply, 500);
  };

  const control = (f: Field, bare: boolean) => {
    const label = labels[f.name];
    const input = (param: string, text: string, props: ComponentProps<"input">) => (
      <label key={param}>
        {bare ? <span className="sr-only">{text}</span> : text}
        <input name={param} defaultValue={filters[param]} placeholder={bare ? text : undefined} onChange={bare ? applySoon : undefined} className="adm-input" {...props} />
      </label>
    );
    const options = optionsOf(f);
    if (options) {
      return (
        <label key={f.name}>
          {bare ? <span className="sr-only">{label}</span> : label}
          <select name={f.name} defaultValue={filters[f.name] ?? ""} onChange={bare ? apply : undefined} className="adm-input">
            <option value="">{bare ? label : copy.all}</option>
            {options.map(([value, text]) => <option key={value} value={value}>{bare ? `${label}: ${text}` : text}</option>)}
          </select>
        </label>
      );
    }
    if (f.kind === "date") return [input(`${f.name}_from`, `${label}: ${copy.from}`, { type: "date" }), input(`${f.name}_to`, `${label}: ${copy.to}`, { type: "date" })];
    return input(f.name, label, { type: "search", enterKeyHint: "search" });
  };

  // What "More filters" hides must still be visible once it is in use.
  const chips = more.flatMap((f) => [["", ""], ["_from", copy.from], ["_to", copy.to]].flatMap(([end, word]) => {
    const key = f.name + end;
    const { [key]: value, ...rest } = filters;
    if (!value) return [];
    const [label, shown] = f.objectId ? [values.user, people[value] ?? value] : [labels[f.name], f.kind === "date" ? formatDay(value) : value];
    return [{ key, text: `${label}${word && ` ${word}`}: ${shown}`, href: tableHref(name, { filters: rest, sort, dir }) }];
  }));

  return (
    <form ref={form} action={`/admin/${name}`} role="search" aria-label={copy.filters} aria-busy={pending} onSubmit={(e) => { e.preventDefault(); apply(); }} className="adm-toolbar">
      {quick.map((f) => control(f, true))}
      <details data-pop className="adm-more">
        <summary className="adm-btn">{copy.moreFilters}<AdminIcon name="down" size={14} /></summary>
        <div className="adm-pop">
          <div>
            {more.map((f) => control(f, false))}
            <label>
              {copy.sort}
              <select name="sort" defaultValue={sort} className="adm-input">
                {fieldsOf(name).filter((f) => f.list && !f.objectId).map((f) => <option key={f.name} value={f.name}>{labels[f.name]}</option>)}
              </select>
            </label>
            <label>
              {copy.order}
              <select name="dir" defaultValue={dir} className="adm-input">
                <option value="asc">{copy.ascending}</option>
                <option value="desc">{copy.descending}</option>
              </select>
            </label>
          </div>
          <button type="submit" className="adm-btn mt-4" data-kind="main">{copy.apply}</button>
        </div>
      </details>
      {/* Enter in a field needs a submit button that isn't inside the closed panel. */}
      <button type="submit" className="sr-only focus-visible:not-sr-only">{copy.apply}</button>
      {chips.map(({ key, text, href }) => <Link key={key} href={href} scroll={false} aria-label={fmt(copy.removeFilter, { name: text })} className="adm-btn">{text}<AdminIcon name="close" size={14} /></Link>)}
      {Object.keys(filters).length > 0 && <Link href={tableHref(name, { sort, dir })} scroll={false} className="adm-btn"><AdminIcon name="filter" size={16} />{copy.clear}</Link>}
    </form>
  );
}
