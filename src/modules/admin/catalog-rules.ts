import { BUSINESS_TYPES, maxLength, PARTNER_FIELDS, PARTNER_REQUIRED, type PartnerErrors, type PartnerField, type PartnerValues } from "./partner-fields";
import { EMAIL } from "./query";
import { PARTNER_STATUSES } from "./records";

/** Rules for spaces and partners. Pure, so the tests can run them. */

/** What a visitor must find on a published space's page, in the order of the form. */
const NEEDED = ["title", "slug", "type", "district", "summary", "description", "capacity", "hourlyRate", "photos"];
const filled = (value: unknown): boolean =>
  typeof value === "string" ? value.trim() !== ""
  : typeof value === "number" ? value > 0
  : Array.isArray(value) ? value.length > 0 && value.every((photo) => filled(photo?.url))
  : Boolean(value) && filled((value as { en?: unknown }).en) && filled((value as { ka?: unknown }).ka);
/** The fields a space still lacks before it can be public. */
export const missingForPublic = (space: Record<string, unknown>) => NEEDED.filter((name) => !filled(space[name]));

const VALID: Partial<Record<PartnerField, (text: string) => boolean>> = {
  businessType: (text) => (BUSINESS_TYPES as readonly string[]).includes(text),
  taxId: (text) => /^(\d{9}|\d{11})$/.test(text), // a company's code, or the personal number of an individual entrepreneur
  status: (text) => (PARTNER_STATUSES as readonly string[]).includes(text),
  email: (text) => text.length <= 254 && EMAIL.test(text),
  phone: (text) => /^\+?[\d ()-]+$/.test(text) && /^\d{6,15}$/.test(text.replace(/\D/g, "")),
  userEmail: (text) => text.length <= 254 && EMAIL.test(text),
};

/** Reads the partner form. `values`: what to store, cleaned; an empty optional field is missing. `typed`: everything as it came, to fill the form again. */
export function parsePartner(form: FormData): { values: PartnerValues; typed: PartnerValues; errors: PartnerErrors } {
  const values: PartnerValues = {};
  const typed: PartnerValues = {};
  const errors: PartnerErrors = {};
  for (const field of PARTNER_FIELDS) {
    const raw = form.get(field);
    typed[field] = typeof raw === "string" ? raw : "";
    const text = field === "email" || field === "userEmail" ? typed[field].trim().toLowerCase() : typed[field].trim();
    if (!text) {
      if (PARTNER_REQUIRED.includes(field)) errors[field] = "required";
    } else if (text.length > maxLength(field) || !(VALID[field]?.(text) ?? true)) errors[field] = "invalid";
    else values[field] = text;
  }
  return { values, typed, errors };
}
