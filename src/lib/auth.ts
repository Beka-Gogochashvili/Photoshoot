import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { io } from "next/cache";
import { headers } from "next/headers";
import { cache } from "react";
import { db, mongo } from "./db";

/** Email + password accounts (docs/PROJECT_BRIEF.md). Users, sessions and accounts live in MongoDB. */
export const auth = betterAuth({
  database: mongodbAdapter(db, { client: mongo }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: { role: { type: "string", defaultValue: "guest", input: false } }, // guest | host | admin
  },
  // Signed copy of the session in a cookie for 5 minutes, so page views don't query the database each time.
  session: { cookieCache: { enabled: true, maxAge: 300 } },
  plugins: [nextCookies()], // keep last: lets Server Actions set the session cookie
});

/** The signed-in user for this request, or null. Reads cookies: call it inside <Suspense>. */
export const getUser = cache(async () => {
  const requestHeaders = await headers();
  await io(); // session expiry checks read the clock: keep them at request time, not in a prerender
  return (await auth.api.getSession({ headers: requestHeaders }))?.user ?? null;
});
