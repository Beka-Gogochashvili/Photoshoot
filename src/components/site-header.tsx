import Link from "next/link";
import { setLocale } from "@/app/actions";
import { locales } from "@/i18n/config";
import { ThemeToggle } from "@/components/theme-toggle";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { signOut } from "@/modules/auth/actions";

const languageNames = { ka: "KA", en: "EN" } as const;

function LanguageSwitch({ label, locale }: { label: string; locale: string }) {
  return (
    <form action={setLocale} aria-label={label} className="flex items-center">
      {locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="px-0.5 text-fg-muted">/</span>}
          <button
            type="submit"
            name="locale"
            value={l}
            lang={l}
            aria-pressed={l === locale}
            className={`min-h-11 min-w-6 px-0.5 transition-colors ${l === locale ? "text-fg" : "text-fg-muted hover:text-fg"}`}
          >
            {languageNames[l]}
          </button>
        </span>
      ))}
    </form>
  );
}

export async function SiteHeader() {
  const [{ locale, copy }, user] = await Promise.all([getI18n(), getUser()]);
  // Signed in: the sign-in link becomes a sign-out button that names the account.
  const account = (className: string) =>
    user ? (
      <form action={signOut} className="contents">
        <button type="submit" title={user.email} className={className}>
          {copy.auth.signOut} <span className="sr-only">({user.name})</span>
        </button>
      </form>
    ) : (
      <Link href="/sign-in" className={className}>
        {copy.nav.signIn}
      </Link>
    );
  const links = [
    { href: "/spaces", label: copy.nav.explore },
    { href: "/#collections", label: copy.nav.collections },
    { href: "/hosts", label: copy.nav.hosts },
  ];

  return (
    <header className="site-header flex items-center justify-between gap-4 border-b border-line px-pad text-[14px] lg:text-[16px]">
      <Link href="/" className="site-wordmark font-hero leading-none">
        FrameSpot
      </Link>

      {/* Spacing in .site-nav (globals.css). The theme switch sits after KA/EN; on phones it is in the menu. */}
      <nav aria-label={copy.nav.main} className="site-nav hidden items-center lg:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="nav-link inline-flex min-h-11 items-center transition-colors hover:text-accent">
            {l.label}
          </Link>
        ))}
        <span aria-hidden="true" className="nav-sep" />
        {account("nav-link inline-flex min-h-11 items-center transition-colors hover:text-accent")}
        <span aria-hidden="true" className="nav-sep" />
        <LanguageSwitch label={copy.nav.language} locale={locale} />
        <ThemeToggle label={copy.nav.theme} />
      </nav>

      {/* Phones: language and theme switches stay visible; the rest folds into a disclosure menu (no JS). */}
      <div className="-mr-2 flex items-center lg:hidden">
        <LanguageSwitch label={copy.nav.language} locale={locale} />
        <ThemeToggle label={copy.nav.theme} />
        <details className="nav-menu">
          <summary aria-label={copy.nav.menu} className="flex size-11 cursor-pointer list-none items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M3 6.5h18M3 12h18M3 17.5h18" />
            </svg>
          </summary>
          <nav aria-label={copy.nav.main} className="absolute inset-x-0 top-full z-30 flex flex-col border-y border-line bg-bg px-pad py-2 text-base">
            {[...links, { href: "/#search", label: copy.nav.search }].map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-12 items-center border-b border-line">
                {l.label}
              </Link>
            ))}
            {account("flex min-h-12 w-full items-center border-b border-line text-left")}
            <ThemeToggle label={copy.nav.theme} withLabel />
          </nav>
        </details>
      </div>
    </header>
  );
}
