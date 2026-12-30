import "server-only";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import type { AuditLog } from "./records";

export const auditLogs = () => db.collection<AuditLog>("auditLogs");

/**
 * Notes what an admin just did. Call it after the change went through, never with passwords, tokens or codes in it.
 * A note that can't be written is reported and doesn't undo the change.
 */
export async function audit(admin: { id: string; name: string }, entry: Pick<AuditLog, "action" | "target" | "targetId" | "targetName" | "from" | "to">) {
  try {
    await auditLogs().insertOne({ _id: new ObjectId(), at: new Date(), actorId: admin.id, actorName: admin.name, ...entry });
  } catch (error) {
    console.error("audit log failed", error instanceof Error ? error.stack : "unknown error");
  }
}
