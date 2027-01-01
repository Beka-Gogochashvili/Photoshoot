import data from "./locations.json";

/** Demo mode switch (default on). DEMO_LISTINGS=off uses the MongoDB listings instead; see ./locations.ts. */
export const DEMO_LISTINGS = process.env.DEMO_LISTINGS !== "off";

/**
 * Placeholder frames for "Shot at FrameSpot" (./frames.json): local and preview builds only. The live site shows approved
 * customer photos there, or nothing: a public-domain photograph of a palace was not shot through FrameSpot.
 */
export const DEMO_SHOTS = DEMO_LISTINGS && process.env.VERCEL_ENV !== "production";

export const demoSlugs = new Set(data.map((l) => l.slug));
