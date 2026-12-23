// Builds the home hero photographs in public/images/hero/v5 from the untouched originals in assets/hero-originals.
// Run: node scripts/hero-images.mjs [photo name]   Output is cached for a year: use a new folder (v6) when a photo changes.
// Each photo gets three framings, so every screen downloads only the part it shows, at its own resolution:
// land = the whole 3:2 photo, tablet = 3:4 and phone = 1:2 (both cut from the original). Nothing is sharpened or enlarged.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const WIDTHS = { land: [1280, 1920, 2560, 3840], tablet: [768, 1152, 1536, 2048], phone: [480, 750, 960, 1280] };
// Crops are thousandths of the photo's width: x and y of the corner, h the height (the full height is 666).
// Quality was picked by comparing crops at 100%: the loft is grainy, so it needs less than the smooth, dark photos, which band first.
const PHOTOS = {
  queluz: { file: "03-A2-Queluz-Palace.jpg", avif: 66, webp: 84, tablet: { x: 290 }, phone: { x: 310 } },
  fashion: { file: "01-B1-Fashion-Photoshoot.jpg", avif: 66, webp: 84, tablet: { x: 228 }, phone: { x: 440, y: 68, h: 598 } },
  mocha: { file: "02-B2-Mocha-Studio.jpg", avif: 66, webp: 84, tablet: { x: 380 }, phone: { x: 505 } },
  loft: { file: "04-F06-Vintage-Loft.jpg", avif: 58, webp: 78, tablet: { x: 360 }, phone: { x: 440 } },
};
const RATIO = { tablet: 3 / 4, phone: 1 / 2 };
const OUT = "public/images/hero/v5";

await mkdir(OUT, { recursive: true });
const only = process.argv[2];
for (const [name, p] of Object.entries(PHOTOS)) {
  if (only && only !== name) continue;
  const src = `assets/hero-originals/${p.file}`;
  const { width: W } = await sharp(src).metadata();
  for (const frame of ["land", "tablet", "phone"]) {
    let cut = sharp(src);
    let cutWidth = W;
    if (frame !== "land") {
      const { x, y = 0, h = 666 } = p[frame];
      const height = Math.round((h * W) / 1000);
      cutWidth = Math.round(height * RATIO[frame]);
      cut = cut.extract({ left: Math.round((x * W) / 1000), top: Math.round((y * W) / 1000), width: cutWidth, height });
    }
    const raw = await cut.raw().toBuffer({ resolveWithObject: true });
    await Promise.all(WIDTHS[frame].map(async (width) => {
      if (width > cutWidth) throw new Error(`${name} ${frame}: ${width}px would enlarge a ${cutWidth}px crop`);
      const sized = sharp(raw.data, { raw: raw.info }).resize({ width });
      const [avif, webp] = await Promise.all([
        sized.clone().avif({ quality: p.avif, effort: 5 }).toFile(`${OUT}/${name}-${frame}-${width}.avif`),
        sized.clone().webp({ quality: p.webp }).toFile(`${OUT}/${name}-${frame}-${width}.webp`),
      ]);
      console.log(`${name}-${frame}-${width}`.padEnd(22), `${avif.width}x${avif.height}`.padEnd(10), `avif ${Math.round(avif.size / 1024)} KB`.padEnd(14), `webp ${Math.round(webp.size / 1024)} KB`);
    }));
  }
}
