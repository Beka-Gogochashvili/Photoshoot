import data from "./locations.json";

/** Demo mode switch (default on). DEMO_LISTINGS=off uses the MongoDB listings instead; see ./locations.ts. */
export const DEMO_LISTINGS = process.env.DEMO_LISTINGS !== "off";

export const demoSlugs = new Set(data.map((l) => l.slug));
