import "server-only";
import { sign } from "./cloudinary-sign";

const { CLOUDINARY_CLOUD_NAME: cloud = "", CLOUDINARY_API_KEY: apiKey = "", CLOUDINARY_API_SECRET: secret = "" } = process.env;
/** False until all three Cloudinary keys are set: the pages then hide the upload forms. */
export const uploadsEnabled = Boolean(cloud && apiKey && secret);

const api = (method: string) => `https://api.cloudinary.com/v1_1/${cloud}/image/${method}`;
const signed = (params: Record<string, string>) => {
  const all = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  return { ...all, signature: sign(all, secret), api_key: apiKey };
};

/** Stores a photo under `publicId` and returns its version. Throws when Cloudinary refuses it. */
export async function uploadImage(file: Blob, publicId: string, { overwrite, size }: { overwrite: boolean; size: number }) {
  const fields = signed({
    public_id: publicId,
    overwrite: String(overwrite),
    allowed_formats: "jpg,png,webp,heic",
    // Re-encoded before it is stored: resized, WebP at a quality with no visible loss, and without the camera's metadata
    // (which can hold the GPS position). Not q_auto: it stores some photos as JPEG, and q_auto:best can make a photo larger.
    transformation: `c_limit,w_${size},h_${size},f_webp,q_85`,
  });
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  body.append("file", file);
  const response = await fetch(api("upload"), { method: "POST", body });
  if (!response.ok) throw new Error(`Cloudinary upload failed (${response.status})`);
  return ((await response.json()) as { version: number }).version;
}

/** Delivery address of a stored image. `transform` is a Cloudinary transformation, e.g. "c_limit,w_800". */
export const imageUrl = (publicId: string, version: number, transform: string) =>
  `https://res.cloudinary.com/${cloud}/image/upload/${transform},f_auto,q_auto/v${version}/${publicId}`;

/** Deletes an image and its copies on the CDN. Throws when Cloudinary didn't; an image that is already gone is fine. */
export async function destroyImage(publicId: string) {
  const body = new URLSearchParams(signed({ public_id: publicId, invalidate: "true" }));
  const response = await fetch(api("destroy"), { method: "POST", body });
  const { result } = (await response.json().catch(() => ({}))) as { result?: string };
  if (result !== "ok" && result !== "not found") throw new Error(`Cloudinary destroy failed (${response.status})`);
}
