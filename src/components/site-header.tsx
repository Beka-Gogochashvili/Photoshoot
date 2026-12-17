import Link from "next/link";
import { setLocale } from "@/app/actions";
import { locales } from "@/i18n/config";
import { getI18n } from "@/lib/locale";

const languageNames = { ka: "KA", en: "EN" } as const;

function LanguageSwitch({ label, locale }: { label: string; locale: string }) {
  return (
    <form action={setLocale} aria-label={label} className="flex items-center">
      {locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="px-0.5 text-stone">/</span>}
          <button
            type="submit"
            name="locale"
            value={l}
            lang={l}
            aria-pressed={l === locale}
            className={`min-h-11 min-w-8 px-1 transition-colors ${l === locale ? "text-ivory" : "text-stone hover:text-ivory"}`}
          >
            {languageNames[l]}
          </button>
        </span>
      ))}
    </form>
  );
}

export async function SiteHeader() {
  const { locale, copy } = await getI18n();
  const links = [
    { href: "/spaces", label: copy.nav.explore },
    { href: "/hosts", label: copy.nav.hosts },
  ];

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-hairline px-pad text-[15px] md:h-[66px] lg:text-[17px]">
      <Link href="/" className="font-editorial text-[26px] leading-none md:text-[36px]">
        FrameSpot
      </Link>

      <nav aria-label={copy.nav.main} className="hidden items-center md:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center px-4 transition-colors hover:text-champagne">
            {l.label}
          </Link>
        ))}
        <span aria-hidden="true" className="mx-5 h-7 w-px bg-hairline" />
        <Link href="/sign-in" className="inline-flex min-h-11 items-center px-4 transition-colors hover:text-champagne">
          {copy.nav.signIn}
        </Link>
        <div className="ml-6">
          <LanguageSwitch label={copy.nav.language} locale={locale} />
        </div>
        <Link href="/#search" aria-label={copy.nav.search} className="ml-6 inline-flex size-11 items-center justify-center transition-colors hover:text-champagne">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.4">
            <circle cx="10.5" cy="10.5" r="7" />
            <path d="m15.5 15.5 6 6" />
          </svg>
        </Link>
      </nav>

      {/* Phones: language switch stays visible; the rest folds into a disclosure menu (no JS). */}
      <div className="flex items-center gap-2 md:hidden">
        <LanguageSwitch label={copy.nav.language} locale={locale} />
        <details className="nav-menu">
          <summary aria-label={copy.nav.menu} className="flex size-11 cursor-pointer list-none items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M3 6.5h18M3 12h18M3 17.5h18" />
            </svg>
          </summary>
          <nav aria-label={copy.nav.main} className="absolute inset-x-0 top-full z-30 flex flex-col border-y border-hairline bg-coal px-pad py-2 text-base">
            {[...links, { href: "/sign-in", label: copy.nav.signIn }, { href: "/#search", label: copy.nav.search }].map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-12 items-center border-b border-hairline last:border-b-0">
                {l.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
