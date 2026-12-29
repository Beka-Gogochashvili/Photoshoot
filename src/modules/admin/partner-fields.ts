/** The partner form's fields. Plain, so the form and the server share it. */
export const PARTNER_FIELDS = ["name", "legalName", "businessType", "taxId", "status", "contactName", "email", "phone", "userEmail", "notes"] as const;
export type PartnerField = (typeof PARTNER_FIELDS)[number];
export type PartnerValues = Partial<Record<PartnerField, string>>;
/** `exists`: another partner has this email. `linked`: the user already belongs to another partner. */
export type PartnerError = "required" | "invalid" | "exists" | "noUser" | "linked";
export type PartnerErrors = Partial<Record<PartnerField, PartnerError>>;

export const PARTNER_REQUIRED: readonly PartnerField[] = ["name", "status", "email"];
export const BUSINESS_TYPES = ["llc", "ie"] as const;
export const maxLength = (field: PartnerField) => (field === "notes" ? 2000 : 200);
