"use server";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export type AuthError = "input" | "weak" | "exists" | "credentials" | "failed";
/** Returned to the form so it can show the error and keep what was typed (never the password). */
export type AuthState = { error: AuthError; name?: string; email?: string } | undefined;

const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Only same-site paths, so a crafted ?next= can't send people to another site. */
function nextPath(form: FormData) {
  const next = field(form, "next");
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

function code(error: unknown) {
  return isAPIError(error) ? String(error.body?.code ?? "") : "";
}

// shortcut: Server Actions call auth.api directly, which skips Better Auth's HTTP rate limiter; add one before launch.
export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const name = field(form, "name");
  const email = field(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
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

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
