import "server-only";
import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onlyAdmin } from "./access";
import { hostProfiles, type Ref } from "./business";
import { toId } from "./query";

const objectIds = (ids: readonly unknown[]) => [...new Set(ids)].flatMap((id) => toId(id) ?? []);

export interface Person { id: string; name: string; email: string; image: string | null }
/** The people with these ids. A deleted one is missing. */
export async function peopleById(ids: readonly unknown[]): Promise<Map<string, Person>> {
  await onlyAdmin();
  const found = await db.collection("user").find({ _id: { $in: objectIds(ids) } }, { projection: { name: 1, email: 1, image: 1 } }).toArray();
  return new Map(found.map((u) => [String(u._id), { id: String(u._id), name: String(u.name || u.email), email: String(u.email), image: typeof u.image === "string" ? u.image : null }]));
}

/** The partner each of these users signs in for, by user id. */
export async function partnersOf(userIds: readonly string[]): Promise<Map<string, Ref>> {
  await onlyAdmin();
  const found = await hostProfiles().find({ userId: { $in: objectIds(userIds) } }, { projection: { name: 1, userId: 1 } }).toArray();
  return new Map(found.map((p) => [String(p.userId), { id: String(p._id), name: p.name }]));
}

/** When each of these accounts last changed, by id. */
export async function accountChanges(ids: readonly string[]): Promise<Map<string, string>> {
  await onlyAdmin();
  const found = await db.collection("account").find({ _id: { $in: objectIds(ids) } }, { projection: { updatedAt: 1 } }).toArray();
  return new Map(found.flatMap((a) => (a.updatedAt instanceof Date ? [[String(a._id), a.updatedAt.toISOString()]] : [])));
}

/** The session the admin is using right now. */
export const currentSessionId = cache(async () => {
  await onlyAdmin();
  return (await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } }))?.session.id;
});

/** How many other devices the admin is signed in on. */
export async function otherSessions() {
  const [admin, current] = await Promise.all([onlyAdmin(), currentSessionId()]);
  return db.collection("session").countDocuments({ userId: new ObjectId(admin.id), _id: { $ne: new ObjectId(current) }, expiresAt: { $gt: new Date() } });
}

/** Whether the database answers. */
export async function databaseAnswers() {
  await onlyAdmin();
  return db.command({ ping: 1 }).then(() => true, () => false);
}
