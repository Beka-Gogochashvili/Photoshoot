export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/heic,.heic";
const MAX_BYTES = 2 * 1024 * 1024;
export const tooLarge = (file: Blob) => file.size > MAX_BYTES;

const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];

/** True for JPG, PNG, WebP and HEIC, judged by the first bytes: a file's name and declared type can lie. */
export async function isPhoto(file: Blob) {
  const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  return (
    head.startsWith("\xff\xd8\xff") ||
    head.startsWith("\x89PNG\r\n\x1a\n") ||
    (head.startsWith("RIFF") && head.slice(8) === "WEBP") ||
    (head.slice(4, 8) === "ftyp" && HEIC_BRANDS.includes(head.slice(8)))
  );
}
