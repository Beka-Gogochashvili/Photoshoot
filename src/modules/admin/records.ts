import type { ObjectId } from "mongodb";
import type { LocalizedText } from "@/i18n/config";

/**
 * Documents the panel reads beyond the ones in collections.ts, as planned in docs/PROJECT_BRIEF.md ("Data model").
 * Money is a whole number of tetri (1/100 GEL). A share nobody stored stays unknown: the panel never works one out from a rate.
 */
export const BOOKING_STATUSES = ["pending_payment", "awaiting_host", "confirmed", "completed", "declined", "expired", "cancelled_by_guest", "cancelled_by_host"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
/** The tabs of the bookings page, and the figures of its report. */
export const BOOKING_GROUPS = {
  held: ["confirmed", "completed"],
  waiting: ["pending_payment", "awaiting_host"],
  off: ["declined", "expired", "cancelled_by_guest", "cancelled_by_host"],
} as const satisfies Record<string, readonly BookingStatus[]>;
export type BookingGroup = keyof typeof BOOKING_GROUPS;

/** Written by the booking engine, read only here. Prices and names are copies made when the booking was: later changes never touch them. */
export interface Booking {
  _id: ObjectId;
  reference: string; // "FS-1024"
  spaceId: ObjectId;
  spaceTitle?: LocalizedText;
  hostId: ObjectId; // hostProfiles
  hostName?: string;
  guestId: ObjectId; // user
  guestName?: string;
  start: Date;
  end: Date;
  price: { currency: "GEL"; subtotal: number; discount?: number; total: number; commissionRate?: number; commission?: number; hostNet?: number };
  status: BookingStatus;
  createdAt: Date;
}

export const PAYMENT_STATUSES = ["paid", "pending", "partially_refunded", "refunded", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYOUT_STATUSES = ["due", "transferred", "failed"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];
interface Split { platform: number; host: number }

/** Written by the payment provider's adapter, read only here. */
export interface Payment {
  _id: ObjectId;
  bookingId: ObjectId;
  provider: string;
  providerRef?: string;
  currency: "GEL";
  amount: number;
  split?: Split;
  status: PaymentStatus;
  createdAt: Date;
  paidAt?: Date;
  refunds?: { amount: number; at: Date; reason?: string; split?: Split }[]; // `split`: what each side gave back
  payout?: { status: PayoutStatus; dueAt?: Date; transferredAt?: Date };
}

export const PARTNER_STATUSES = ["active", "pending", "suspended", "archived"] as const;
export type PartnerStatus = (typeof PARTNER_STATUSES)[number];
/** A business that offers spaces. Apart from its login: `userId` links one when there is one. */
export interface HostProfile {
  _id: ObjectId;
  name: string;
  legalName?: string;
  businessType?: "llc" | "ie";
  taxId?: string;
  contactName?: string;
  email: string;
  phone?: string;
  userId?: ObjectId;
  status: PartnerStatus;
  notes?: string;
  commissionRate?: number; // shown, never edited or used in sums here
  payout?: { bankName?: string; iban?: string }; // shown masked
  createdAt: Date;
  updatedAt: Date;
}

export const DISPUTE_STATUSES = ["open", "in_review", "resolved"] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];
export interface Dispute {
  _id: ObjectId;
  bookingId: ObjectId;
  openedBy?: ObjectId; // user
  reason: string;
  status: DisputeStatus;
  createdAt: Date;
  history?: { at: Date; by: string; from?: DisputeStatus; to?: DisputeStatus; note?: string }[]; // `by`: the admin's name
}

/** What admins did. Only ever added to (audit.ts); the panel has no way to change or delete an entry. */
export const AUDIT_ACTIONS = ["created", "updated", "deleted", "status", "role", "approved", "rejected", "revoked", "note"] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export const AUDIT_TARGETS = ["photo", "space", "partner", "user", "session", "account", "verification", "dispute"] as const;
export type AuditTarget = (typeof AUDIT_TARGETS)[number];
export interface AuditLog {
  _id: ObjectId;
  at: Date;
  actorId: string;
  actorName: string;
  action: AuditAction;
  target: AuditTarget;
  targetId: string;
  targetName: string;
  from?: string; // status or role before and after
  to?: string;
}
