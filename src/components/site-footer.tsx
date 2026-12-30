import Link from "next/link";
import { Logo } from "@/components/logo";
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
    <footer className="site-footer border-t border-line bg-bg px-pad py-7 text-fg md:py-9">
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
        <Link href="/" className="site-wordmark inline-flex min-h-11 items-center leading-none">
          <Logo />
        </Link>
        <nav aria-label={copy.footer.nav} className="site-footer-nav flex flex-wrap text-[15px] md:-mx-5">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center transition-colors hover:text-accent md:px-5">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
