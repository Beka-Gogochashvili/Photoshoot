"use server";
import { refresh } from "next/cache";
import { getAdmin } from "@/lib/auth";
import { audit } from "./audit";
import { bookings, disputes } from "./business";
import { parseDispute, type DisputeError } from "./people-rules";
import { toId } from "./query";

/**
 * Changes the status of a dispute, adds a note, or both, and keeps it in the history. The booking and its payment are never touched.
 * `from`: the status the admin saw. If someone else changed it since, nothing is saved.
 */
export async function saveDispute(id: string, from: string, to: string, text: string): Promise<{ error: DisputeError } | undefined> {
  try {
    const admin = await getAdmin();
    const _id = toId(id);
    if (!admin || !_id) return { error: "failed" };
    const change = parseDispute(from, to, text);
    if ("error" in change) return change;
    const { note } = change;
    const moved = change.from !== change.to && { from: change.from, to: change.to };
    const before = await disputes().findOneAndUpdate(
      { _id, status: change.from },
      { $set: { status: change.to }, $push: { history: { at: new Date(), by: admin.name, ...moved, ...(note && { note }) } } },
      { projection: { bookingId: 1 } },
    );
    if (!before) {
      refresh(); // shows how it is now
      return { error: "changed" };
    }
    const booking = await bookings().findOne({ _id: before.bookingId }, { projection: { reference: 1 } });
    await audit(admin, { action: moved ? "status" : "note", target: "dispute", targetId: _id.toHexString(), targetName: booking?.reference ?? `…${_id.toHexString().slice(-6)}`, ...moved });
    refresh();
  } catch (error) {
    console.error("saving a dispute failed", error instanceof Error ? error.stack : "unknown error");
    return { error: "failed" };
  }
}
