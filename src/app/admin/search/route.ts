import type { NextRequest } from "next/server";
import { getI18n } from "@/lib/locale";
import { onlyAdmin } from "@/modules/admin/access";
import { searchRecords } from "@/modules/admin/search";

/** Records for the search in the header. For admins only: anyone else gets a 404. */
export async function GET(request: NextRequest) {
  await onlyAdmin();
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const headers = { "Cache-Control": "no-store" };
  if (q.length < 2 || q.length > 100) return Response.json({ error: "invalid" }, { status: 400, headers });
  const { locale } = await getI18n();
  return Response.json(await searchRecords(q, locale), { headers });
}
