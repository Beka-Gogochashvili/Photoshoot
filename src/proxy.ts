import { NextResponse, type NextRequest } from "next/server";
import { DEMO_LISTINGS, demoSlugs } from "@/modules/demo/mode";

/**
 * Unknown listing URLs get a real 404 status. The page itself can't send one: with Cache Components the
 * prerendered shell goes out (with 200) before the page checks its slug. Rewriting to a path no route
 * matches makes Next serve the not-found page with 404.
 * shortcut: demo mode only (its slugs are known here); MongoDB listings keep the in-page notFound (noindex, status 200) until this checks the database too.
 */
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (DEMO_LISTINGS && slug && !demoSlugs.has(decodeURIComponent(slug))) {
    return NextResponse.rewrite(new URL("/_listing-not-found", request.url));
  }
}

export const config = { matcher: "/spaces/:slug" };
