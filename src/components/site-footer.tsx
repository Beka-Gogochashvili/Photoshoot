import Link from "next/link";
import { getI18n } from "@/lib/locale";

export async function SiteFooter() {
  const { copy } = await getI18n();
  const links = [
    { href: "/spaces", label: copy.footer.explore },
    { href: "/hosts", label: copy.footer.hosts },
    { href: "/terms", label: copy.footer.terms },
    { href: "/privacy", label: copy.footer.privacy },
  ];

  return (
    <footer className="border-t border-line bg-bg px-pad py-7 text-fg md:py-9">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
        <Link href="/" className="font-editorial text-[28px] leading-none md:text-[36px]">
          FrameSpot
        </Link>
        <nav aria-label={copy.footer.nav} className="-mx-2.5 flex flex-wrap text-[14px] sm:text-[15px] md:text-[17px]">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center px-2.5 transition-colors hover:text-accent md:px-5">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
