import Link from "next/link";
import { getI18n } from "@/lib/locale";

/** Placeholder for pages linked from the nav and footer that are not built yet. */
export async function ComingSoon({ title }: { title: (copy: Awaited<ReturnType<typeof getI18n>>["copy"]) => string }) {
  const { copy } = await getI18n();
  return (
    <section className="flex min-h-[60vh] flex-col items-start justify-center gap-5 bg-coal px-pad py-20 text-ivory">
      <p className="text-sm text-stone">{copy.soon.title}</p>
      <h1 className="font-editorial t-lg">{title(copy)}</h1>
      <p className="max-w-[40ch] text-ivory/85">{copy.soon.body}</p>
      <Link href="/" className="inline-flex min-h-11 items-center border-b border-champagne text-champagne hover:text-ivory">
        {copy.soon.back}
      </Link>
    </section>
  );
}
