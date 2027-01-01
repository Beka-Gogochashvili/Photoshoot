import "server-only";
import type { Filter, ObjectId } from "mongodb";
import { cacheLife, cacheTag } from "next/cache";
import { imageUrl } from "@/lib/cloudinary";
import { db } from "@/lib/db";

/** Only approved photos are public. */
export type PhotoStatus = "pending" | "approved" | "rejected";
export interface ShootPhoto {
  _id: ObjectId;
  userId: string;
  slug: string; // the space
  publicId: string; // Cloudinary
  version: number;
  status: PhotoStatus;
  createdAt: Date;
  // Set by the admin's latest decision. A rejected photo without `decidedAt` is from before rejections kept the image: that one is gone.
  decidedAt?: Date;
  decidedBy?: string; // user id
  reason?: string; // why it was rejected; for admins only
}

export const hasImage = (p: Pick<ShootPhoto, "status" | "decidedAt">) => p.status !== "rejected" || Boolean(p.decidedAt);
/** `hasImage` as a query. */
export const WITH_IMAGE: Filter<ShootPhoto> = { $or: [{ status: { $ne: "rejected" } }, { decidedAt: { $exists: true } }] };

/** Photos people share from their shoots. shortcut: no indexes; add {userId} and {slug, status} once there are thousands. */
export const shootPhotos = () => db.collection<ShootPhoto>("shootPhotos");
export const shootTag = (slug: string) => `shoots:${slug}`;
/** Everything that shows approved photos of more than one space. */
export const SHOTS_TAG = "shoots";

const view = (p: ShootPhoto) => ({ id: p._id.toHexString(), slug: p.slug, status: p.status, url: p.status === "rejected" ? null : imageUrl(p.publicId, p.version, "c_limit,w_800") });
export type PhotoView = ReturnType<typeof view>;

export async function listOwnPhotos(userId: string) {
  return (await shootPhotos().find({ userId }).sort({ _id: -1 }).toArray()).map(view);
}

/** The latest approved photos of a space. */
export async function listSpacePhotos(slug: string) {
  "use cache";
  cacheTag(shootTag(slug));
  cacheLife("minutes");
  return (await shootPhotos().find({ slug, status: "approved" }).sort({ _id: -1 }).limit(12).toArray()).map(view);
}
