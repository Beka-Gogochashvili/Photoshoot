import "server-only";
import type { Document, ObjectId } from "mongodb";
import type { LocalizedText } from "@/i18n/config";
import { isConnected, onlyAdmin } from "./access";
import { disputes, PAGE_SIZE, type Ref } from "./business";
import { toId } from "./query";
import { DISPUTE_STATUSES, type Dispute, type DisputeStatus } from "./records";

export interface DisputeView {
  id: string;
  booking: { id: string; reference: string; space: LocalizedText | null } | null; // null: the booking is gone
  customer: Ref | null;
  partner: Ref | null;
  openedBy: Ref | null;
  reason: string;
  status: DisputeStatus;
  createdAt: string;
  history: { at: string; by: string; from?: DisputeStatus; to?: DisputeStatus; note?: string }[]; // newest first
}

const join = (from: string, localField: string, as: string, fields: string[]): Document => ({ $lookup: { from, localField, foreignField: "_id", as, pipeline: [{ $project: Object.fromEntries(fields.map((f) => [f, 1])) }] } });
/** Adds the booking and the people of it, in one query for the whole page. Names on the booking itself win. */
const JOINS: Document[] = [
  join("bookings", "bookingId", "booking", ["reference", "spaceTitle", "guestId", "guestName", "hostId", "hostName"]),
  join("user", "booking.guestId", "guest", ["name"]),
  join("hostProfiles", "booking.hostId", "host", ["name"]),
  join("user", "openedBy", "opener", ["name"]),
];
type Named = { _id: ObjectId; name?: string };
type Joined = Dispute & {
  booking: { _id: ObjectId; reference?: string; spaceTitle?: LocalizedText; guestId: ObjectId; guestName?: string; hostId: ObjectId; hostName?: string }[];
  guest: Named[];
  host: Named[];
  opener: Named[];
};

function view({ _id, booking: [booking], guest: [guest], host: [host], opener: [opener], ...d }: Joined): DisputeView {
  return {
    id: String(_id),
    booking: booking ? { id: String(booking._id), reference: booking.reference || `…${String(booking._id).slice(-6)}`, space: booking.spaceTitle ?? null } : null,
    customer: booking ? { id: String(booking.guestId), name: booking.guestName || guest?.name || "—" } : null,
    partner: booking ? { id: String(booking.hostId), name: booking.hostName || host?.name || "—" } : null,
    openedBy: opener ? { id: String(opener._id), name: opener.name || "—" } : null,
    reason: d.reason,
    status: d.status,
    createdAt: d.createdAt.toISOString(),
    history: (d.history ?? []).map(({ at, by, from, to, note }) => ({ at: at.toISOString(), by, from, to, note })).reverse(),
  };
}

/** One page of disputes, newest first, and how many there are per status. null: disputes aren't connected yet. */
export async function listDisputes({ status, page }: { status?: DisputeStatus; page: number }) {
  if (!(await isConnected("disputes"))) return null;
  const counts = Object.fromEntries(DISPUTE_STATUSES.map((s) => [s, 0])) as Record<DisputeStatus, number>;
  for (const group of await disputes().aggregate<{ _id: DisputeStatus; count: number }>([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray()) if (group._id in counts) counts[group._id] = group.count;
  const all = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const total = status ? counts[status] : all;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const at = Math.min(page, pages);
  const found = await disputes().aggregate<Joined>([{ $match: status ? { status } : {} }, { $sort: { createdAt: -1, _id: -1 } }, { $skip: (at - 1) * PAGE_SIZE }, { $limit: PAGE_SIZE }, ...JOINS]).toArray();
  return { rows: found.map(view), counts, all, total, page: at, pages };
}

export async function getDispute(id: string): Promise<DisputeView | null> {
  await onlyAdmin();
  const _id = toId(id);
  const found = _id && (await disputes().aggregate<Joined>([{ $match: { _id } }, ...JOINS]).next());
  return found ? view(found) : null;
}
