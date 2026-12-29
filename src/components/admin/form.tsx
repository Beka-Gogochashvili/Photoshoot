"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { announce } from "@/components/admin/toast";
import { localized } from "@/app/admin/format";
import { catalogCopy } from "@/i18n/admin/catalog";
import type { Locale } from "@/i18n/config";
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

/** What the site knows for these fields: offered to choose from, but anything else stored there is kept. */
export const known = { type: spaceTypes, district: districts, styles, amenities };
const knownFor = (f: Field) => (f.name in known ? known[f.name as keyof typeof known] : undefined);

/** The long form of a space, in the order a listing is made. Fields missing here still show, in a last group. */
const GROUPS: Partial<Record<CollectionName, [keyof (typeof en)["admin"]["groups"], string[]][]>> = {
  spaces: [
    ["basics", ["title", "slug", "hostId", "status", "type", "district", "featured"]],
    ["text", ["summary", "description", "light"]],
    ["features", ["styles", "amenities", "capacity", "areaSqm", "ceilingM"]],
    ["booking", ["hostName", "hourlyRate", "minHours", "bookingMode", "cancellationPolicy", "packages", "houseRules"]],
    ["media", ["photos", "approxLocation"]],
  ],
};

/** Texts in two languages and lists of tags are typed in fields of their own; the server gets them in one, as before. */
function join(fields: readonly Field[], data: FormData) {
  const all = (key: string) => data.getAll(key).map((v) => String(v).trim()).filter(Boolean);
  for (const { name } of fields) {
    if (data.has(`${name}.en`)) {
      const both = { en: all(`${name}.en`)[0] ?? "", ka: all(`${name}.ka`)[0] ?? "" };
      data.set(name, both.en || both.ka ? JSON.stringify(both, null, 2) : "");
    }
    if (data.has(`${name}.other`)) data.set(name, [...all(`${name}.tag`), ...all(`${name}.other`)].join(", "));
  }
}

/** Create (no `row`) and edit form of one collection. `partners`: whom a space can belong to; `partner`: the one a new space starts with. */
export function AdminForm({ name, row, copy, locale, cancelHref, partners, partner }: { name: CollectionName; row?: Row; copy: (typeof en)["admin"]; locale: Locale; cancelHref: string; partners?: { id: string; label: string }[]; partner?: string }) {
  const mode = row ? "edit" : "create";
  const fields = fieldsOf(name).filter((f) => f[mode]);
  const uid = useId(); // Next keeps earlier pages in the document, hidden: ids must differ between two forms
  const form = useRef<HTMLFormElement>(null);

  const [state, action, pending] = useActionState<SaveState, FormData>(async (prev, data) => {
    join(fields, data);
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
      try {
        unstable_rethrow(error); // the redirect after saving
      } catch (redirected) {
        if (name === "spaces") announce(copy.saved);
        throw redirected;
      }
      return { error: "failed", values }; // no connection: keep what was typed
    }
  }, undefined);
  const isBad = (f: Field) => f.name === state?.field || Boolean(state?.missing?.includes(f.name));
  const errors = { ...copy.errors, incomplete: catalogCopy[locale].incomplete };

  useEffect(() => {
    if (state) (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form.current?.querySelector<HTMLElement>("[role=alert]"))?.focus();
  }, [state]);

  function valueOf(f: Field) {
    const stored = row ? row[f.name] : f.name === "hostId" ? partner : undefined;
    const current = stored === null || stored === undefined ? "" : String(stored);
    return (state ? state.values[f.name] : current) || (f.kind === "json" ? templates[f.name] : "") || "";
  }

  function control(f: Field, value: string, describedBy: string | undefined) {
    const props = { id: `${uid}f-${f.name}`, name: f.name, "aria-invalid": isBad(f) || undefined, "aria-describedby": describedBy, className: "adm-input" };
    if (f.name === "hostId") {
      return (
        <select key={value} {...props} defaultValue={value}>
          <option value="">{copy.notSet}</option>
          {value && !partners?.some((p) => p.id === value) && <option value={value}>…{value.slice(-6)}</option>}
          {partners?.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      );
    }
    switch (f.kind) {
      case "select":
        // The key: React's reset after an action would otherwise put back the first choice.
        return (
          <select key={value} {...props} required={f.required} defaultValue={value}>
            {!f.required && <option value="">{copy.notSet}</option>}
            {f.options?.map((o) => <option key={o} value={o}>{(copy.values as Record<string, string>)[o]}</option>)}
          </select>
        );
      case "json":
      case "longText":
        return <textarea {...props} required={f.required} defaultValue={value} rows={Math.min(18, Math.max(4, value.split("\n").length + 1))} spellCheck={f.kind === "longText"} className={`adm-input ${f.kind === "json" ? "font-mono" : ""}`} />;
      case "secret":
        return <input {...props} type="password" required={f.required} autoComplete="new-password" />;
      case "image":
        return <input {...props} type="file" required={f.required} accept={IMAGE_TYPES} />;
      default: {
        const terms = knownFor(f);
        return (
          <>
            <input {...props} type={f.kind === "email" ? "email" : "text"} inputMode={f.kind === "number" ? "decimal" : undefined} required={f.required} defaultValue={value} autoComplete="off" list={terms && `${uid}l-${f.name}`} />
            {terms && <datalist id={`${uid}l-${f.name}`}>{terms.map((t) => <option key={t.slug} value={t.slug}>{t.label[locale]}</option>)}</datalist>}
          </>
        );
      }
    }
  }

  function field(f: Field) {
    const value = valueOf(f);
    const bad = isBad(f);
    const both = f.kind === "json" ? localized(value) : null;
    const terms = f.kind === "tags" ? knownFor(f) : undefined;
    const hints = copy.hints as Record<string, string>;
    const hint = hints[`${name}.${f.name}.${mode}`] ?? hints[`${name}.${f.name}`] ?? hints[f.name] ?? (both ? hints.localized : hints[f.kind]);
    const describedBy = [bad && `${uid}e-${f.name}`, hint && `${uid}h-${f.name}`].filter(Boolean).join(" ") || undefined;
    const label = <>{(copy.fields as Record<string, string>)[f.name]}{!f.required && f.kind !== "boolean" && <span> ({copy.optional})</span>}</>;
    const below = (
      <>
        {bad && state && <p id={`${uid}e-${f.name}`} data-bad>{errors[state.error]}</p>}
        {hint && <p id={`${uid}h-${f.name}`}>{hint}</p>}
      </>
    );
    if (f.kind === "boolean") {
      return (
        <div key={f.name} className="adm-field" data-wide>
          <label htmlFor={`${uid}f-${f.name}`} className="flex! w-fit items-center gap-2.5 py-1">
            <input key={value} id={`${uid}f-${f.name}`} name={f.name} type="checkbox" value="true" defaultChecked={value === "true"} aria-describedby={describedBy} className="adm-check" />
            {label}
          </label>
          {below}
        </div>
      );
    }
    if (both) {
      const Text = f.name === "title" ? "input" : "textarea";
      return (
        <fieldset key={f.name} aria-describedby={describedBy} className="adm-field" data-wide>
          <legend>{label}</legend>
          <div className="adm-pair">
            {([["ka", copy.georgian], ["en", copy.english]] as const).map(([lang, language]) => (
              <label key={lang}>
                {language}
                <Text name={`${f.name}.${lang}`} lang={lang} defaultValue={both[lang]} aria-invalid={(bad && !both[lang]) || undefined} rows={Text === "input" ? undefined : f.name === "description" ? 6 : 3} className="adm-input" />
              </label>
            ))}
          </div>
          {below}
        </fieldset>
      );
    }
    if (terms) {
      const tags = value.split(",").map((t) => t.trim()).filter(Boolean);
      return (
        <fieldset key={`${f.name} ${value}`} aria-describedby={describedBy} className="adm-field" data-wide>
          <legend>{label}</legend>
          <div className="adm-tags">
            {terms.map((t) => (
              <label key={t.slug}><input type="checkbox" name={`${f.name}.tag`} value={t.slug} defaultChecked={tags.includes(t.slug)} className="adm-check" />{t.label[locale]}</label>
            ))}
          </div>
          <input name={`${f.name}.other`} defaultValue={tags.filter((tag) => !terms.some((t) => t.slug === tag)).join(", ")} aria-label={`${(copy.fields as Record<string, string>)[f.name]}: ${copy.otherTags}`} placeholder={copy.otherTags} aria-invalid={bad || undefined} autoComplete="off" className="adm-input" />
          {below}
        </fieldset>
      );
    }
    return (
      <div key={f.name} className="adm-field" data-wide={f.kind === "json" || f.kind === "longText" || f.kind === "image" || undefined}>
        <label htmlFor={`${uid}f-${f.name}`}>{label}</label>
        {control(f, value, describedBy)}
        {below}
      </div>
    );
  }

  const groups = GROUPS[name] ?? [];
  const placed = groups.flatMap(([, names]) => names);
  const rest = fields.filter((f) => !placed.includes(f.name));
  return (
    <form ref={form} action={action} noValidate className="adm-form">
      {state && !fields.some(isBad) && <p role="alert" tabIndex={-1} className="adm-note outline-none" data-tone="bad"><AdminIcon name="info" />{errors[state.error]}</p>}
      {groups.map(([group, names]) => (
        <section key={group} aria-label={copy.groups[group]} className="adm-group">
          <h2 className="adm-h2">{copy.groups[group]}</h2>
          <div className="adm-fields">{names.flatMap((n) => fields.find((f) => f.name === n) ?? []).map(field)}</div>
        </section>
      ))}
      {rest.length > 0 && <div className="adm-group"><div className="adm-fields">{rest.map(field)}</div></div>}
      <div className="adm-savebar">
        <button type="submit" disabled={pending} className="adm-btn" data-kind="main">{pending ? copy.working : row ? copy.save : copy.create}</button>
        <Link href={cancelHref} className="adm-btn">{copy.cancel}</Link>
      </div>
    </form>
  );
}
