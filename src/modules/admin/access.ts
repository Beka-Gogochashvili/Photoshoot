import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

/** The signed-in admin, read from the database once per page view however many parts of the page ask. */
export const currentAdmin = cache(() => getAdmin(false));

/** Every read checks the role itself: a page that forgets to can't leak data. */
export async function onlyAdmin() {
  const admin = await currentAdmin();
  if (!admin) notFound();
  return admin;
}

/** The collections that exist. One that doesn't is a feature not connected yet, and its figures are "—" instead of 0. */
const existing = cache(async () => new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name)));
export async function isConnected(name: "bookings" | "payments" | "disputes") {
  await onlyAdmin();
  return (await existing()).has(name);
}
