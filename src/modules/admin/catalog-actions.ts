"use server";

import { ObjectId, type Filter } from "mongodb";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "./audit";
import { bookings, hostProfiles, storedSpaces, type StoredSpace } from "./business";
import { missingForPublic, parsePartner } from "./catalog-rules";
import { SPACE_STATUSES, type SpaceStatus } from "./collections";
import type { PartnerErrors, PartnerValues } from "./partner-fields";
import { toId } from "./query";
import { PARTNER_STATUSES, type HostProfile, type PartnerStatus } from "./records";

type Failure = { error: string } | undefined;
const report = (what: string, error: unknown) => console.error(what, error instanceof Error ? error.stack : "unknown error");

export async function setSpaceStatus(id: string, status: SpaceStatus): Promise<Failure> {
  try {
    const admin = await getAdmin();
    const _id = toId(id);
    if (!admin || !_id || !SPACE_STATUSES.includes(status)) return { error: "failed" };
    const space = await storedSpaces().findOne({ _id } as Filter<StoredSpace>);
    if (!space) return { error: "failed" };
    if (status === "published" && missingForPublic({ ...space }).length) return { error: "incomplete" };
    const from = space.status || "published";
    if (from !== status) {
      await storedSpaces().updateOne({ _id } as Filter<StoredSpace>, { $set: { status } });
      updateTag("spaces");
      await audit(admin, { action: "status", target: "space", targetId: _id.toHexString(), targetName: space.title?.en ?? space.slug, from, to: status });
    }
    refresh();
  } catch (error) {
    report("space status failed", error);
    return { error: "failed" };
  }
}

/** What the form gets back when a partner wasn't saved. `failed`: nothing is wrong with the fields. */
export type PartnerState = { errors: PartnerErrors; failed?: boolean; values: PartnerValues } | undefined;

/** Creates (no `id`) or edits a partner. The commission rate and bank details are never touched here. */
export async function savePartner(id: string | null, _prev: PartnerState, form: FormData): Promise<PartnerState> {
  let typed: PartnerValues = {};
  let saved: ObjectId;
  try {
    const admin = await getAdmin();
    const editing = toId(id);
    if (!admin || !(form instanceof FormData) || (id !== null && !editing)) return { errors: {}, failed: true, values: typed };
    const parsed = parsePartner(form);
    typed = parsed.typed;
    const { errors, values: { userEmail, ...fields } } = parsed;
    const others = editing ? { _id: { $ne: editing } } : {};
    const user = userEmail && !errors.userEmail ? await db.collection("user").findOne({ email: userEmail }, { projection: { _id: 1 } }) : null;
    // shortcut: neither has a unique index, so two saves at the same moment could both pass; add them when several admins edit partners.
    if (fields.email && (await hostProfiles().findOne({ ...others, email: fields.email }, { projection: { _id: 1 } }))) errors.email = "exists";
    if (userEmail && !user) errors.userEmail = "noUser";
    if (user && (await hostProfiles().findOne({ ...others, userId: user._id }, { projection: { _id: 1 } }))) errors.userEmail = "linked";
    if (Object.keys(errors).length) return { errors, values: typed };

    const now = new Date();
    const set = { ...fields, ...(user && { userId: user._id }), updatedAt: now } as HostProfile;
    const entry = { target: "partner", targetName: set.name } as const;
    if (editing) {
      const unset = Object.fromEntries((["legalName", "businessType", "taxId", "contactName", "phone", "userId", "notes"] as const).filter((key) => set[key] === undefined).map((key) => [key, "" as const]));
      const before = await hostProfiles().findOneAndUpdate({ _id: editing }, { $set: set, ...(Object.keys(unset).length > 0 && { $unset: unset }) }, { projection: { status: 1 } });
      if (!before) return { errors: {}, failed: true, values: typed };
      saved = editing;
      const change = before.status !== set.status ? ({ action: "status", from: before.status, to: set.status } as const) : ({ action: "updated" } as const);
      await audit(admin, { ...entry, targetId: saved.toHexString(), ...change });
    } else {
      saved = new ObjectId();
      await hostProfiles().insertOne({ ...set, _id: saved, createdAt: now });
      await audit(admin, { ...entry, targetId: saved.toHexString(), action: "created" });
    }
  } catch (error) {
    report("partner save failed", error);
    return { errors: {}, failed: true, values: typed };
  }
  redirect(`/admin/partners#partner-${saved.toHexString()}`);
}

/** The partner's spaces keep their own statuses. */
export async function setPartnerStatus(id: string, status: PartnerStatus): Promise<Failure> {
  try {
    const admin = await getAdmin();
    const _id = toId(id);
    if (!admin || !_id || !PARTNER_STATUSES.includes(status)) return { error: "failed" };
    const before = await hostProfiles().findOneAndUpdate({ _id }, { $set: { status, updatedAt: new Date() } }, { projection: { name: 1, status: 1 } });
    if (!before) return { error: "failed" };
    if (before.status !== status) await audit(admin, { action: "status", target: "partner", targetId: _id.toHexString(), targetName: before.name, from: before.status, to: status });
    refresh();
  } catch (error) {
    report("partner status failed", error);
    return { error: "failed" };
  }
}

/** Only a partner nothing refers to: one with spaces or bookings is archived. */
export async function deletePartner(id: string): Promise<Failure> {
  try {
    const admin = await getAdmin();
    const _id = toId(id);
    if (!admin || !_id) return { error: "failed" };
    const [space, booking] = await Promise.all([storedSpaces().findOne({ hostId: _id } as Filter<StoredSpace>, { projection: { _id: 1 } }), bookings().findOne({ hostId: _id }, { projection: { _id: 1 } })]);
    if (space || booking) return { error: "inUse" };
    const gone = await hostProfiles().findOneAndDelete({ _id }, { projection: { name: 1 } });
    if (gone) await audit(admin, { action: "deleted", target: "partner", targetId: _id.toHexString(), targetName: gone.name });
    refresh();
  } catch (error) {
    report("partner delete failed", error);
    return { error: "failed" };
  }
}
