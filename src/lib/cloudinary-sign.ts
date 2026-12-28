import { createHash } from "node:crypto";

/** Cloudinary's request signature: the sorted parameters followed by the API secret, SHA-1. */
export function sign(params: Record<string, string>, secret: string) {
  const text = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}
