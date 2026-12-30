"use server";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { auth, getAdmin } from "@/lib/auth";
import { signOut } from "@/modules/auth/actions";
import { audit } from "./audit";

type Failure = { error: "failed" };

/** Ends the session of whoever calls it and goes home. Returns only when that failed. */
export async function endOwnSession(): Promise<Failure> {
  await signOut();
  return { error: "failed" };
}

/** Signs the admin out everywhere but here. */
export async function endOtherSessions(): Promise<Failure | undefined> {
  try {
    const admin = await getAdmin();
    if (!admin) return { error: "failed" };
    await auth.api.revokeOtherSessions({ headers: await headers() });
    await audit(admin, { action: "revoked", target: "session", targetId: admin.id, targetName: admin.name });
    refresh();
  } catch (error) {
    console.error("ending other sessions failed", error instanceof Error ? error.stack : "unknown error");
    return { error: "failed" };
  }
}
