import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/i18n/config";

/** Send every path without a locale prefix to its localized version (Georgian by default). */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return;

  const preferred = request.cookies.get("NEXT_LOCALE")?.value;
  const locale = preferred && (locales as readonly string[]).includes(preferred) ? preferred : defaultLocale;

  request.nextUrl.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, API routes and files with an extension (images, favicon…).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
