import Link from "next/link";
import { copy } from "@/lib/locale";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="container-page flex h-18 items-center justify-between gap-6">
        <Link href="/" className="font-display text-[28px] leading-none tracking-[0.01em] no-underline">
          FrameSpot
        </Link>
        <nav aria-label="Main" className="hidden gap-9 text-[15px] md:flex">
          <Link href="/spaces" className="hover:text-terracotta">{copy.nav.spaces}</Link>
          <Link href="/spaces?style=old-tbilisi" className="hover:text-terracotta">{copy.nav.collections}</Link>
          <Link href="#" className="hover:text-terracotta">{copy.nav.host}</Link>
        </nav>
        <div className="flex items-center gap-5 text-[15px]">
          <span className="hidden text-graphite sm:inline" title="Georgian arrives with localization">ქართ · EN</span>
          <Link href="#" className="border border-ink px-4 py-2.5 hover:bg-ink hover:text-paper">
            {copy.nav.signIn}
          </Link>
        </div>
      </div>
    </header>
  );
}
