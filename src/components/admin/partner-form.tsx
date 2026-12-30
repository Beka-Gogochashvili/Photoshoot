"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useId, useRef } from "react";
import { AdminIcon } from "@/components/admin/icon";
import { announce } from "@/components/admin/toast";
import type { CatalogCopy } from "@/i18n/admin/catalog";
import type { AdminCopy } from "@/i18n/admin/common";
import { savePartner, type PartnerState } from "@/modules/admin/catalog-actions";
import { BUSINESS_TYPES, maxLength, PARTNER_REQUIRED, type PartnerField, type PartnerValues } from "@/modules/admin/partner-fields";
import { PARTNER_STATUSES } from "@/modules/admin/records";

const GROUPS: ["business" | "contact", PartnerField[]][] = [
  ["business", ["name", "legalName", "businessType", "taxId", "status"]],
  ["contact", ["contactName", "email", "phone", "userEmail", "notes"]],
];

/** Create (no `id`) and edit form of a partner, in the look of form.tsx. */
export function PartnerForm({ id, partner, copy, t, optional, cancelHref }: { id?: string; partner?: PartnerValues; copy: Pick<AdminCopy, "save" | "cancel" | "partner">; t: CatalogCopy; optional: string; cancelHref: string }) {
  const uid = useId(); // Next keeps earlier pages in the document, hidden: ids must differ between two forms
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<PartnerState, FormData>(async (prev, data) => {
    try {
      return await savePartner(id ?? null, prev, data);
    } catch (error) {
      try {
        unstable_rethrow(error); // the redirect after saving
      } catch (redirected) {
        announce(t.saved);
        throw redirected;
      }
      return { errors: {}, failed: true, values: Object.fromEntries([...data].filter(([, value]) => typeof value === "string")) }; // no connection: keep what was typed
    }
  }, undefined);

  useEffect(() => {
    if (state) (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? form.current?.querySelector<HTMLElement>("[role=alert]"))?.focus();
  }, [state]);

  function field(name: PartnerField) {
    const value = (state?.values ?? partner)?.[name] ?? "";
    const required = PARTNER_REQUIRED.includes(name);
    const error = state?.errors[name];
    const hint = (t.hint as Partial<Record<PartnerField, string>>)[name];
    const messages = t.error as Record<string, string>;
    const props = { id: `${uid}p-${name}`, name, required, defaultValue: value, "aria-invalid": error ? true : undefined, "aria-describedby": [error && `${uid}e-${name}`, hint && `${uid}h-${name}`].filter(Boolean).join(" ") || undefined, className: "adm-input" };
    const options = name === "status" ? PARTNER_STATUSES.map((s) => [s, copy.partner[s]]) : name === "businessType" ? [["", "—"], ...BUSINESS_TYPES.map((b) => [b, t.businessType[b]])] : undefined;
    return (
      <div key={name} className="adm-field" data-wide={name === "notes" || undefined}>
        <label htmlFor={props.id}>{t.field[name]}{!required && <span> ({optional})</span>}</label>
        {/* The key: React's reset after an action would otherwise put back the first choice. */}
        {options ? <select key={value} {...props}>{options.map(([option, label]) => <option key={option} value={option}>{label}</option>)}</select>
          : name === "notes" ? <textarea {...props} maxLength={maxLength(name)} rows={4} />
          : <input {...props} maxLength={maxLength(name)} type={name === "email" || name === "userEmail" ? "email" : name === "phone" ? "tel" : "text"} inputMode={name === "taxId" ? "numeric" : undefined} autoComplete="off" />}
        {error && <p id={`${uid}e-${name}`} data-bad>{error === "invalid" ? messages[name === "userEmail" ? "email" : name] ?? messages.invalid : messages[error]}</p>}
        {hint && <p id={`${uid}h-${name}`}>{hint}</p>}
      </div>
    );
  }

  return (
    <form ref={form} action={action} noValidate className="adm-form">
      {state?.failed && <p role="alert" tabIndex={-1} className="adm-note outline-none" data-tone="bad"><AdminIcon name="info" />{t.error.failed}</p>}
      {GROUPS.map(([group, names]) => (
        <section key={group} aria-labelledby={`${uid}g-${group}`} className="adm-group">
          <h2 id={`${uid}g-${group}`} className="adm-h2">{t[group]}</h2>
          <div className="adm-fields">{names.map(field)}</div>
        </section>
      ))}
      <p className="adm-muted text-[0.8125rem]">{t.paymentSetup}</p>
      <div className="adm-savebar">
        <button type="submit" disabled={pending} className="adm-btn" data-kind="main">{pending ? t.working : copy.save}</button>
        <Link href={cancelHref} className="adm-btn">{copy.cancel}</Link>
      </div>
    </form>
  );
}
