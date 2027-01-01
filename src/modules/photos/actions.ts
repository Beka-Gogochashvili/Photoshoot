"use server";
import { ObjectId } from "mongodb";
import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { auth, getAdmin, getUserNow } from "@/lib/auth";
import { destroyImage, imageUrl, uploadImage, uploadsEnabled } from "@/lib/cloudinary";
import { isPhoto, tooLarge } from "@/lib/image-file";
import { allowRequest, UPLOADS } from "@/lib/rate-limit";
import { audit } from "@/modules/admin/audit";
import { toId } from "@/modules/admin/query";
import { getSpaceBySlug } from "@/modules/spaces/repository";
import { SHOTS_TAG, shootPhotos, shootTag, WITH_IMAGE, type PhotoStatus } from "./repository";

export type PhotoError = "failed" | "tooMany" | "limit" | "size" | "type";
type Failure = { error: PhotoError };

const MAX_PHOTOS = 40; // per person
const avatarId = (userId: string) => `framespot/avatars/${userId}`;

/** Runs an action's work; anything unexpected is logged and shown as "failed". */
async function attempt<T>(name: string, work: () => Promise<T | Failure>): Promise<T | Failure> {
  try {
    return await work();
  } catch (error) {
    console.error(`${name} failed`, error);
    return { error: "failed" };
  }
}

/** Why this person can't upload this file, if so. The browser's own checks can be skipped, so everything is checked here. */
async function refuse(userId: string, file: Blob): Promise<Failure | undefined> {
  if (!allowRequest(`upload:${userId}`, Date.now(), UPLOADS)) return { error: "tooMany" };
  if (!(file instanceof Blob)) return { error: "type" };
  if (tooLarge(file)) return { error: "size" };
  if (!(await isPhoto(file))) return { error: "type" };
}

export async function changeAvatar(file: Blob): Promise<Failure | undefined> {
  return attempt("avatar", async () => {
    const user = await getUserNow();
    if (!user || !uploadsEnabled) return { error: "failed" };
    const refused = await refuse(user.id, file);
    if (refused) return refused;
    const publicId = avatarId(user.id);
    const version = await uploadImage(file, publicId, { overwrite: true, size: 512 });
    await auth.api.updateUser({ body: { image: imageUrl(publicId, version, "c_fill,g_face,w_256,h_256") }, headers: await headers() });
  });
}

export async function sharePhoto(slug: string, file: Blob): Promise<Failure | undefined> {
  return attempt("photo upload", async () => {
    const user = await getUserNow();
    if (!user || !uploadsEnabled || typeof slug !== "string" || !(await getSpaceBySlug(slug))) return { error: "failed" };
    const refused = await refuse(user.id, file);
    if (refused) return refused;
    if ((await shootPhotos().countDocuments({ userId: user.id, ...WITH_IMAGE })) >= MAX_PHOTOS) return { error: "limit" };
    const _id = new ObjectId();
    const publicId = `framespot/shoots/${user.id}/${_id.toHexString()}`;
    const version = await uploadImage(file, publicId, { overwrite: false, size: 2560 });
    try {
      await shootPhotos().insertOne({ _id, userId: user.id, slug, publicId, version, status: "pending", createdAt: new Date() });
    } catch (error) {
      await destroyImage(publicId); // don't keep an image nobody can see or delete
      throw error;
    }
    refresh();
  });
}

/** The owner removes a photo for good, also from Cloudinary. */
export async function deletePhoto(id: string): Promise<Failure | undefined> {
  return attempt("photo delete", async () => {
    const user = await getUserNow();
    const photo = user && (await shootPhotos().findOne({ _id: new ObjectId(String(id)), userId: user.id }));
    if (!photo) return { error: "failed" };
    await destroyImage(photo.publicId);
    await shootPhotos().deleteOne({ _id: photo._id });
    updateTag(shootTag(photo.slug));
    updateTag(SHOTS_TAG);
  });
}

/** Changes the photo only if it still is as the admin saw it: when two admins decide at the same time, the second one is told and doesn't overrule the first. */
async function decide(id: string, from: PhotoStatus, to: "approved" | "rejected", reason?: string) {
  return attempt<{ error: "decided" } | undefined>("photo review", async () => {
    const admin = await getAdmin();
    const _id = toId(id);
    const allowed: unknown[] = ["pending", to === "approved" ? "rejected" : "approved"];
    if (!admin || !_id || !allowed.includes(from)) return { error: "failed" };
    const photo = await shootPhotos().findOneAndUpdate(
      { $and: [{ _id, status: from }, WITH_IMAGE] },
      { $set: { status: to, decidedAt: new Date(), decidedBy: admin.id, ...(reason && { reason }) }, ...(!reason && { $unset: { reason: "" } }) },
    );
    refresh();
    if (!photo) return { error: "decided" };
    updateTag(shootTag(photo.slug));
    updateTag(SHOTS_TAG);
    await audit(admin, { action: to, target: "photo", targetId: photo._id.toHexString(), targetName: photo.slug, from, to });
  });
}

/** Makes a waiting photo public, or one rejected earlier whose image is still there. `from`: its status on the admin's screen. */
export async function approvePhoto(id: string, from: PhotoStatus) {
  return decide(id, from, "approved");
}

/** Declines a waiting photo or takes down a public one. The image is kept, so the decision can be changed; deleting it is a separate step. */
export async function rejectPhoto(id: string, from: PhotoStatus, reason: string) {
  return decide(id, from, "rejected", typeof reason === "string" ? reason.trim().slice(0, 500) : undefined);
}
