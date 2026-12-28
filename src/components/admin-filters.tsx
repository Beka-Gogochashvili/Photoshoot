import Link from "next/link";
import { inputClass, linkClass, tableHref } from "@/app/admin/format";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fieldsOf, type CollectionName, type ListQuery } from "@/modules/admin/collections";

/** The filters of one table: a plain GET form, so it works without JavaScript and its result can be linked to. */
export function AdminFilters({ name, query, copy }: { name: CollectionName; query: ListQuery; copy: Dictionary["admin"] }) {
  const fields = fieldsOf(name).filter((f) => f.filter);
  const active = Object.keys(query.filters).length;
  const labels = copy.fields as Record<string, string>;
  const values = copy.values as Record<string, string>;
  const input = (param: string, label: string, props: React.ComponentProps<"input">) => (
    <label key={param} className="min-w-0 text-sm text-fg-muted">
      {label}
      <input name={param} defaultValue={query.filters[param]} className={inputClass} {...props} />
    </label>
  );
  return (
    <details open={active > 0 || fields.length <= 4} className="mt-6 border-y border-line">
      <summary className="py-3 text-[15px] transition-colors hover:text-accent">{copy.filters}{active > 0 && ` (${active})`}</summary>
      {/* The key empties the fields when "Clear" changes the URL without a page load. */}
      <form key={JSON.stringify(query.filters)} action={`/admin/${name}`} className="pb-5">
        <input type="hidden" name="sort" value={query.sort} />
        <input type="hidden" name="dir" value={query.dir} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] items-end gap-x-3 gap-y-4">
          {fields.flatMap((f) => {
            const label = labels[f.name];
            if (f.kind === "select" || f.kind === "boolean") {
              return (
                <label key={f.name} className="min-w-0 text-sm text-fg-muted">
                  {label}
                  <select name={f.name} defaultValue={query.filters[f.name] ?? ""} className={inputClass}>
                    <option value="">{copy.all}</option>
                    {f.kind === "boolean"
                      ? <><option value="true">{copy.yes}</option><option value="false">{copy.no}</option></>
                      : f.options?.map((o) => <option key={o} value={o}>{values[o]}</option>)}
                  </select>
                </label>
              );
            }
            if (f.kind === "date" || f.kind === "number") {
              const props = f.kind === "date" ? { type: "date" } : { type: "number", step: "any" };
              const [from, to] = f.kind === "date" ? [copy.from, copy.to] : [copy.min, copy.max];
              return [input(`${f.name}_from`, `${label}: ${from}`, props), input(`${f.name}_to`, `${label}: ${to}`, props)];
            }
            return input(f.name, label, { type: "text" });
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <button type="submit" className="btn">{copy.apply}</button>
          <Link href={tableHref(name, { sort: query.sort, dir: query.dir })} className={linkClass}>{copy.clear}</Link>
        </div>
      </form>
    </details>
  );
}
