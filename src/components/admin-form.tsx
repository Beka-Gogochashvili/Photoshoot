"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { inputClass, toLocalInput } from "@/app/admin/format";
import type en from "@/i18n/dictionaries/en.json";
import { IMAGE_TYPES, tooLarge } from "@/lib/image-file";
import { saveRow } from "@/modules/admin/actions";
import { fieldsOf, type CollectionName, type Field, type Row, type SaveState } from "@/modules/admin/collections";
import { amenities, districts, spaceTypes, styles } from "@/modules/taxonomy/data";

const text = { en: "", ka: "" };
const templates: Record<string, string> = Object.fromEntries(
  Object.entries({
    title: text,
    summary: text,
    description: text,
    light: text,
    photos: [{ url: "", alt: text }],
    packages: [{ id: "half-day", name: text, hours: 4, maxPeople: 5, price: 0 }],
    houseRules: [text],
    approxLocation: { lat: 41.69, lng: 44.8 },
  }).map(([name, value]) => [name, JSON.stringify(value, null, 2)]),
);

/** The slugs the site knows, listed in the hint of the fields that hold them. */
const known: Record<string, string> = Object.fromEntries(
  Object.entries({ type: spaceTypes, district: districts, styles, amenities }).map(([name, terms]) => [name, terms.map((t) => t.slug).join(", ")]),
);

/** Create (no `row`) and edit form of one collection. */
export function AdminForm({ name, row, copy }: { name: CollectionName; row?: Row; copy: (typeof en)["admin"] }) {
  const mode = row ? "edit" : "create";
  const fields = fieldsOf(name).filter((f) => f[mode]);
  const form = useRef<HTMLFormElement>(null);

  const [state, action, pending] = useActionState<SaveState, FormData>(async (prev, data) => {
    const values: Record<string, string> = {};
    for (const f of fields) {
      const value = data.get(f.name);
      if (typeof value === "string" && f.kind !== "secret") values[f.name] = value;
      if (value instanceof File && tooLarge(value)) return { error: "size", field: f.name, values };
      // An optional example nobody touched is not data.
      if (f.kind === "json" && !f.required && typeof value === "string" && value.replace(/\r\n/g, "\n") === templates[f.name]) data.set(f.name, "");
    }
    try {
      return await saveRow(name, row?.id ?? null, prev, data);
    } catch (error) {
      unstable_rethrow(error); // the redirect after saving
      return { error: "failed", values }; // no connection: keep what was typed
    }
  }, undefined);
  const badField = fields.find((f) => f.name === state?.field)?.name;

  useEffect(() => {
    if (state) (form.current?.querySelector<HTMLElement>("[aria-invalid]") ?? form.current?.querySelector<HTMLElement>("[role=alert]"))?.focus();
  }, [state]);

  function control(f: Field, describedBy: string | undefined) {
    const stored = row?.[f.name];
    const current = stored === null || stored === undefined ? "" : f.kind === "date" ? toLocalInput(String(stored)) : String(stored);
    const value = (state ? state.values[f.name] : current) || (f.kind === "json" ? templates[f.name] : "") || "";
    const props = { id: `f-${f.name}`, name: f.name, "aria-invalid": badField === f.name || undefined, "aria-describedby": describedBy, className: inputClass };
    switch (f.kind) {
      case "select":
        // The key: React's reset after an action would otherwise put back the first choice.
        return (
          <select key={value} {...props} required={f.required} defaultValue={value}>
            {!f.required && <option value="">{copy.notSet}</option>}
            {f.options?.map((o) => <option key={o} value={o}>{(copy.values as Record<string, string>)[o]}</option>)}
          </select>
        );
      case "boolean":
        return <input key={value} {...props} type="checkbox" value="true" defaultChecked={value === "true"} className="size-5 shrink-0" />;
      case "json":
      case "longText":
        return <textarea {...props} required={f.required} defaultValue={value} rows={Math.min(18, Math.max(4, value.split("\n").length + 1))} spellCheck={f.kind === "longText"} className={`${inputClass} py-3 ${f.kind === "json" ? "font-mono" : ""}`} />;
      case "secret":
        return <input {...props} type="password" required={f.required} autoComplete="new-password" />;
      case "image":
        return <input {...props} type="file" required={f.required} accept={IMAGE_TYPES} className={`${inputClass} py-3`} />;
      default:
        return <input {...props} type={f.kind === "date" ? "datetime-local" : f.kind === "email" ? "email" : "text"} inputMode={f.kind === "number" ? "decimal" : undefined} required={f.required} defaultValue={value} autoComplete="off" />;
    }
  }

  return (
    <form ref={form} action={action} noValidate className="mt-8 flex max-w-[40rem] flex-col gap-6">
      {state && !badField && <p role="alert" tabIndex={-1} className="border-l-2 border-accent pl-3 text-[15px] outline-none">{copy.errors[state.error]}</p>}
      {fields.map((f) => {
        const hints = copy.hints as Record<string, string>;
        const hint = [hints[`${name}.${f.name}.${mode}`] ?? hints[`${name}.${f.name}`] ?? hints[f.name] ?? hints[f.kind], known[f.name] && `${copy.known} ${known[f.name]}`].filter(Boolean).join(" ");
        const bad = badField === f.name;
        const label = (
          <label htmlFor={`f-${f.name}`} className={f.kind === "boolean" ? "flex-1 py-3 text-[15px]" : "text-sm text-fg-muted"}>
            {(copy.fields as Record<string, string>)[f.name]}
            {!f.required && f.kind !== "boolean" && ` (${copy.optional})`}
          </label>
        );
        const input = control(f, [bad && `e-${f.name}`, hint && `h-${f.name}`].filter(Boolean).join(" ") || undefined);
        return (
          <div key={f.name}>
            {f.kind === "boolean" ? <div className="flex items-center gap-3">{input}{label}</div> : <>{label}{input}</>}
            {bad && state && <p id={`e-${f.name}`} className="mt-1.5 border-l-2 border-accent pl-3 text-[15px]">{copy.errors[state.error]}</p>}
            {hint && <p id={`h-${f.name}`} className="mt-1.5 text-sm text-fg-muted [overflow-wrap:anywhere]">{hint}</p>}
          </div>
        );
      })}
      <button type="submit" disabled={pending} className="btn self-start">{pending ? copy.working : row ? copy.save : copy.create}</button>
    </form>
  );
}
