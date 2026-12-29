"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AdminIcon } from "@/components/admin/icon";
import type { AdminCopy } from "@/i18n/admin/common";
import { PERIODS, type PeriodKey } from "@/modules/admin/period";

/** Changes parameters of the address, keeps the others, and goes back to the first page of a table. */
function useParams() {
  const router = useRouter();
  const path = usePathname();
  const now = useSearchParams();
  const [pending, start] = useTransition();
  const set = (change: Record<string, string>) => {
    const params = new URLSearchParams(now);
    for (const [key, value] of Object.entries({ page: "", ...change })) if (value) params.set(key, value); else params.delete(key);
    start(() => router.push(`${path}${params.size ? `?${params}` : ""}`, { scroll: false }));
  };
  return { now, set, pending };
}

/** The period of every figure on the page: `period`, and `from`/`to` for chosen dates. `all`: the name of "no period", where that is the default; its value is "". */
export function PeriodSelect({ value, first, last, copy, all }: { value: PeriodKey | ""; first: string; last: string; copy: AdminCopy["period"]; all?: string }) {
  const { set, pending } = useParams();
  const [custom, setCustom] = useState(value === "custom");
  const [shown, setShown] = useState(value);
  if (shown !== value) { setShown(value); setCustom(value === "custom"); } // Back, or a link, changed it
  return (
    <div className="adm-period" aria-busy={pending}>
      {custom && (
        <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); set({ period: "custom", from: String(data.get("from")), to: String(data.get("to")), bar: "" }); }}>
          <label>{copy.from}<input type="date" name="from" required max={last} defaultValue={first} onChange={(e) => { const to = e.currentTarget.form?.elements.namedItem("to"); if (to instanceof HTMLInputElement) to.min = e.currentTarget.value; }} className="adm-input" /></label>
          <label>{copy.to}<input type="date" name="to" required min={first} defaultValue={last} className="adm-input" /></label>
          <button type="submit" className="adm-btn">{copy.apply}</button>
        </form>
      )}
      <select aria-label={copy.label} value={custom ? "custom" : value} onChange={(e) => { const key = e.target.value; setCustom(key === "custom"); if (key !== "custom") set({ period: key === "30" && !all ? "" : key, from: "", to: "", bar: "" }); }} className="adm-input">
        {all && <option value="">{all}</option>}
        {PERIODS.map((key) => <option key={key} value={key}>{copy[key]}</option>)}
      </select>
    </div>
  );
}

export interface FilterField { name: string; label: string; options?: { value: string; label: string }[]; date?: boolean } // neither options nor date: a search field

/** Search and lists above a table. They apply by themselves and live in the address, so Back and shared links work. */
export function Toolbar({ fields, copy, children }: { fields: FilterField[]; copy: Pick<AdminCopy, "clear" | "filters" | "all">; children?: React.ReactNode }) {
  const { now, set, pending } = useParams();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const current = JSON.stringify(Object.fromEntries(fields.map((f) => [f.name, now.get(f.name) ?? ""])));
  // The fields follow the address: "Clear", tabs and Back change it without a page load.
  useEffect(() => {
    for (const [name, value] of Object.entries(JSON.parse(current) as Record<string, string>)) {
      const field = form.current?.elements.namedItem(name);
      if ((field instanceof HTMLInputElement || field instanceof HTMLSelectElement) && field !== document.activeElement) field.value = value;
    }
  }, [current]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const apply = () => {
    clearTimeout(timer.current);
    const data = new FormData(form.current!);
    set(Object.fromEntries(fields.map((f) => [f.name, String(data.get(f.name) ?? "").trim()])));
  };
  const used = fields.some((f) => now.get(f.name));
  return (
    <form ref={form} role="search" aria-label={copy.filters} aria-busy={pending} onSubmit={(e) => { e.preventDefault(); apply(); }} className="adm-toolbar">
      {fields.map((f) => (
        <label key={f.name}>
          <span className={f.date ? undefined : "sr-only"}>{f.label}</span>
          {f.date ? (
            <input type="date" name={f.name} defaultValue={now.get(f.name) ?? ""} onChange={(e) => { clearTimeout(timer.current); if (!e.target.validity.badInput) timer.current = setTimeout(apply, 800); }} className="adm-input min-w-0" />
          ) : f.options ? (
            <select name={f.name} defaultValue={now.get(f.name) ?? ""} onChange={apply} className="adm-input">
              <option value="">{f.label}: {copy.all}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <input type="search" name={f.name} defaultValue={now.get(f.name) ?? ""} placeholder={f.label} maxLength={200} enterKeyHint="search" onChange={() => { clearTimeout(timer.current); timer.current = setTimeout(apply, 400); }} className="adm-input" />
          )}
        </label>
      ))}
      {used && <button type="button" onClick={() => { form.current?.reset(); for (const f of fields) { const field = form.current?.elements.namedItem(f.name); if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = ""; } apply(); }} className="adm-btn"><AdminIcon name="filter" size={16} />{copy.clear}</button>}
      {children}
    </form>
  );
}
