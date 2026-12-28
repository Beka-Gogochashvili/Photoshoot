"use server";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { allowRequest } from "@/lib/rate-limit";
import { safeNext } from "./next-path";

export type AuthError = "input" | "weak" | "exists" | "credentials" | "notLinked" | "tooMany" | "failed";
/** Returned to the form so it can show the error and keep what was typed (never the password). */
export type AuthState = { error: AuthError; name?: string; email?: string } | undefined;

const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

const nextPath = (form: FormData) => safeNext(field(form, "next"));

function code(error: unknown) {
  return isAPIError(error) ? String(error.body?.code ?? "") : "";
}

// Server Actions call auth.api directly, which skips Better Auth's own HTTP rate limiter.
// Sign-in, sign-up and Google share one count per IP. The first address is the visitor's: Vercel overwrites this header.
async function allowed() {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return allowRequest(`auth:${ip}`);
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const name = field(form, "name");
  const email = field(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!(await allowed())) return { error: "tooMany", name, email };
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "input", name, email };
  if (password.length < 8 || password.length > 128) return { error: "weak", name, email };
  try {
    await auth.api.signUpEmail({ body: { name, email, password }, headers: await headers() });
  } catch (error) {
    const c = code(error);
    if (c.startsWith("USER_ALREADY_EXISTS")) return { error: "exists", name, email };
    if (c.startsWith("PASSWORD_TOO")) return { error: "weak", name, email };
    if (c === "INVALID_EMAIL") return { error: "input", name, email };
    console.error("sign-up failed", error);
    return { error: "failed", name, email };
  }
  redirect(nextPath(form));
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = field(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!(await allowed())) return { error: "tooMany", email };
  if (!email || !password) return { error: "credentials", email };
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (error) {
    const c = code(error);
    if (c === "INVALID_EMAIL_OR_PASSWORD" || c === "INVALID_EMAIL") return { error: "credentials", email };
    console.error("sign-in failed", error);
    return { error: "failed", email };
  }
  redirect(nextPath(form));
}

/** Sends the person to Google. Signs in or creates the account when they come back (api/auth/callback/google). */
export async function signInWithGoogle(form: FormData) {
  const next = nextPath(form);
  const back = `/sign-in?next=${encodeURIComponent(next)}`;
  if (!(await allowed())) redirect(`${back}&error=too_many`);
  let url: string | undefined;
  try {
    ({ url } = await auth.api.signInSocial({ body: { provider: "google", callbackURL: next, errorCallbackURL: back }, headers: await headers() }));
  } catch (error) {
    console.error("google sign-in failed", error);
  }
  redirect(url ?? `${back}&error=failed`);
}

/** Deletes the session in MongoDB and its cookies, then goes home. Returns only when that failed. */
export async function signOut(): Promise<{ failed: true }> {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    console.error("sign-out failed", error);
    return { failed: true };
  }
  redirect("/");
}
