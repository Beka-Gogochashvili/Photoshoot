"use server";

import { cookies } from "next/headers";
import { hasLocale } from "@/i18n/config";
import { LOCALE_COOKIE } from "@/lib/locale";

/** Header language switch: remembers the choice for a year. */
export async function setLocale(formData: FormData) {
  const value = String(formData.get("locale"));
  if (!hasLocale(value)) return;
  (await cookies()).set(LOCALE_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
