import Link from "next/link";
import { copy } from "@/lib/locale";
import { styles } from "@/modules/taxonomy/data";
import { tx } from "@/lib/locale";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="flex flex-col gap-3 md:col-span-2">
          <span className="font-display text-[28px] leading-none">FrameSpot</span>
          <p className="max-w-sm text-graphite">{copy.footer.tagline}</p>
        </div>
        <div className="flex flex-col gap-2">
          <span className="label mb-1">{copy.footer.explore}</span>
          {styles.slice(0, 4).map((style) => (
            <Link key={style.slug} href={`/spaces?style=${style.slug}`} className="hover:text-terracotta">
              {tx(style.label)}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <span className="label mb-1">{copy.footer.company}</span>
          <Link href="#" className="hover:text-terracotta">{copy.footer.hosts}</Link>
          <Link href="#" className="hover:text-terracotta">{copy.footer.about}</Link>
          <Link href="#" className="hover:text-terracotta">{copy.footer.terms}</Link>
          <Link href="#" className="hover:text-terracotta">{copy.footer.privacy}</Link>
        </div>
      </div>
    </footer>
  );
}
