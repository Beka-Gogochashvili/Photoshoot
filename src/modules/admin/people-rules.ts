import { DISPUTE_STATUSES, type DisputeStatus } from "./records";

/** Pure rules of the people and disputes pages, so the tests can run them. */

export const NOTE_MAX = 1000;
export type DisputeError = "failed" | "nothing" | "tooLong" | "changed";

const isStatus = (value: unknown): value is DisputeStatus => DISPUTE_STATUSES.some((s) => s === value);

/** Checks what the browser sent for a dispute. `from`: the status the admin saw. Every status can follow every other: a resolved dispute can be reopened. */
export function parseDispute(from: unknown, to: unknown, text: unknown): { from: DisputeStatus; to: DisputeStatus; note: string } | { error: DisputeError } {
  if (!isStatus(from) || !isStatus(to) || typeof text !== "string") return { error: "failed" };
  const note = text.trim();
  if (note.length > NOTE_MAX) return { error: "tooLong" };
  return from === to && !note ? { error: "nothing" } : { from, to, note };
}

/** A verification's identifier with everything that may be a one-time token taken out: "reset-password:x7…" is "reset-password:…". Emails stay. */
export const maskIdentifier = (identifier: string) =>
  /^(auth-state:|[a-z]+-[a-z]+:|delete-account-)/.exec(identifier)?.[0].concat("…") ?? (/^[^\s:]+@[^\s@:]+$/.test(identifier) ? identifier : "…");

export type Purpose = "google" | "password" | "deletion" | "email" | "other";
/** What a verification is for. Its identifier is never shown as it is: Better Auth puts one-time tokens there ("auth-state:…", "reset-password:…", "delete-account-…"). */
export function purposeOf(identifier: string): { purpose: Purpose; email?: string } {
  const email = /[^\s@:]+@[^\s@:]+$/.exec(identifier)?.[0];
  const purpose = /^auth-state:/.test(identifier) ? "google" : /^(reset|forget)-/.test(identifier) ? "password" : /^delete-account-/.test(identifier) ? "deletion" : email ? "email" : "other";
  return { purpose, email };
}
