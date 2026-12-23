import Link from "next/link";
import { getI18n } from "@/lib/locale";

type Text = (copy: Awaited<ReturnType<typeof getI18n>>["copy"]) => string;

/** A title, a sentence and a way home: pages that are not built yet, and the not-found page (with its own `body`). */
export async function ComingSoon({ title, body = (copy) => copy.soon.body }: { title: Text; body?: Text }) {
  const { copy } = await getI18n();
  return (
    <section className="flex min-h-[60vh] flex-col items-start justify-center gap-5 bg-bg px-pad py-20 text-fg">
      <h1 className="t-section">{title(copy)}</h1>
      <p className="t-body max-w-[40ch] text-fg-muted">{body(copy)}</p>
      <Link href="/" className="inline-flex min-h-11 items-center border-b border-accent text-accent transition-colors hover:text-fg">
        {copy.soon.back}
      </Link>
    </section>
  );
}
