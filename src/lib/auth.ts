import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { io } from "next/cache";
import { headers } from "next/headers";
import { cache } from "react";
import { db, mongo } from "./db";

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
/** False until both Google keys are set: the pages then hide the Google button. */
export const googleEnabled = Boolean(clientId && clientSecret);

/** Email + password and Google accounts (docs/PROJECT_BRIEF.md). Users, sessions and accounts live in MongoDB. */
export const auth = betterAuth({
  database: mongodbAdapter(db, { client: mongo }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // Better Auth refuses to join a Google login to a password account whose email was never verified. Keep that default:
  // otherwise someone could register another person's email first and share the account once they arrive with Google.
  socialProviders: clientId && clientSecret ? { google: { clientId, clientSecret, prompt: "select_account" } } : {},
  onAPIError: { errorURL: "/sign-in" },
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

/**
 * Like getUser, but read from the database, not the 5-minute cookie copy: a deleted person or session is out at once.
 * `renew: false` leaves the session cookie alone: setting it in a Server Action makes Next load the whole page again.
 */
export async function getUserNow(renew = true) {
  return (await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true, disableRefresh: !renew } }))?.user ?? null;
}

/** The signed-in admin, or null. */
export async function getAdmin(renew = true) {
  const user = await getUserNow(renew);
  return user?.role === "admin" ? user : null;
}
