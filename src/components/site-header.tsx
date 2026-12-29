import Image from "next/image";
import Link from "next/link";
import { setLocale } from "@/app/actions";
import { locales } from "@/i18n/config";
import { NavLink } from "@/components/nav-link";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";

const languageNames = { ka: "KA", en: "EN" } as const;

const profileIcon = <><circle cx="12" cy="7.75" r="4" /><path d="M4.25 20.5c.5-4.1 3.7-6.25 7.75-6.25s7.25 2.15 7.75 6.25" /></>;
const heartIcon = <path d="M12 20.25S3.75 15.4 3.75 9.2A4.45 4.45 0 0 1 12 6.9a4.45 4.45 0 0 1 8.25 2.3c0 6.2-8.25 11.05-8.25 11.05Z" />;
const photoIcon = <><rect x="3.75" y="4.75" width="16.5" height="14.5" rx="2" /><circle cx="8.75" cy="9.5" r="1.5" /><path d="m4 16.5 4.5-4 3.5 3 3.5-3.5 4.5 4" /></>;
const panelIcon = <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9.5h16M10 9.5V20" /></>;
const checkIcon = <path d="m5 12.5 4.5 4.5L19 7.5" />;
const calendarIcon = <><rect x="4" y="5.25" width="16" height="15" rx="2" /><path d="M4 10h16M8.25 3v4M15.75 3v4" /></>;

function LanguageSwitch({ label, locale }: { label: string; locale: string }) {
  return (
    <form action={setLocale} aria-label={label} className="flex items-center">
      {locales.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="text-fg-muted">/</span>}
          <button
            type="submit"
            name="locale"
            value={l}
            lang={l}
            aria-pressed={l === locale}
            className={`lang-btn min-h-11 px-1 transition-colors ${l === locale ? "text-fg underline decoration-accent underline-offset-[6px]" : "text-fg-muted hover:text-fg"}`}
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
  const { signOut, pending, signOutFailed, account } = copy.auth;
  const signOutButton = (className: string) => <SignOutButton label={signOut} pendingLabel={pending} failed={signOutFailed} className={className} />;
  const identity = user && (
    <div className="min-w-0 leading-snug [overflow-wrap:anywhere]">
      {user.name && <p className="text-[15px] font-semibold text-fg">{user.name}</p>}
      <p className="mt-0.5 text-[13px] text-fg-muted">{user.email}</p>
    </div>
  );
  const accountLinks = (
    <ul className="account-links">
      {([["/account", copy.account.profile, profileIcon], ["/account/favorites", copy.account.favorites, heartIcon], ["/account/bookings", copy.account.bookings, calendarIcon], ["/account/photos", copy.photos.title, photoIcon], ...(user?.role === "admin" ? [["/admin/photos", copy.photos.review, checkIcon], ["/admin", copy.admin.title, panelIcon]] as const : [])] as const).map(([href, label, icon]) => (
        <li key={href}>
          <Link href={href} className="account-row">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  // Signed in: a quiet icon that opens the account panel.
  // `slot`: keeps the width of the "Sign in" link it stands in for, so the links beside it never move.
  const accountMenu = (className: string, slot?: string) => (
    <details data-pop className={`account ${className}`}>
      <summary aria-label={account} title={account} className="grid min-h-11 min-w-11 cursor-pointer list-none place-items-center">
        {slot && <span aria-hidden="true" className="invisible col-start-1 row-start-1">{slot}</span>}
        {user?.image ? <Image src={user.image} alt="" width={30} height={30} unoptimized referrerPolicy="no-referrer" className="z-[1] col-start-1 row-start-1 size-[30px] rounded-full object-cover" /> : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="col-start-1 row-start-1 size-[21px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            {profileIcon}
          </svg>
        )}
      </summary>
      <div className="account-panel">
        {identity}
        {accountLinks}
        {signOutButton("account-row")}
      </div>
    </details>
  );
  const links = [
    { href: "/spaces", label: copy.nav.explore },
    { href: "/#collections", label: copy.nav.collections },
    { href: "/#how", label: copy.nav.how },
    { href: "/hosts", label: copy.nav.hosts },
  ];

  return (
    <header className="site-header flex items-center justify-between gap-4 border-b border-line px-pad text-[14px] lg:text-[16px]">
      <NavLink href="/" className="site-wordmark inline-flex min-h-11 items-center font-hero leading-none">
        FrameSpot
      </NavLink>

      {/* Spacing in .site-nav (globals.css; the home page's header: nav.css). The theme switch sits after KA/EN; on phones it is in the menu. */}
      <nav aria-label={copy.nav.main} className="site-nav -mr-[11px] hidden items-center lg:flex">
        {links.map((l) => (
          <NavLink key={l.href} href={l.href} className="nav-link inline-flex min-h-11 items-center transition-colors hover:text-accent">
            <span>{l.label}</span>
          </NavLink>
        ))}
        {user ? accountMenu("", copy.nav.signIn) : (
          <NavLink href="/sign-in" className="nav-link inline-flex min-h-11 min-w-11 items-center justify-center transition-colors hover:text-accent"><span>{copy.nav.signIn}</span></NavLink>
        )}
        <LanguageSwitch label={copy.nav.language} locale={locale} />
        <ThemeToggle label={copy.nav.theme} />
      </nav>

      {/* Phones and tablets: language and theme switches stay visible; the rest folds into a disclosure menu (no JS).
          Signed in, tablets have room for the account icon; on phones the account is the last part of the menu. */}
      <div className="-mr-2 flex items-center lg:hidden">
        <LanguageSwitch label={copy.nav.language} locale={locale} />
        <ThemeToggle label={copy.nav.theme} />
        {user && accountMenu("hidden md:block")}
        <details data-pop className="nav-menu">
          <summary aria-label={copy.nav.menu} className="flex size-11 cursor-pointer list-none items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M3 6.5h18M3 12h18M3 17.5h18" />
            </svg>
          </summary>
          <nav aria-label={copy.nav.main} className="absolute inset-x-0 top-full z-30 flex flex-col border-y border-line bg-bg px-pad py-2 text-base">
            {[...links, { href: "/#search", label: copy.nav.search }].map((l) => (
              <NavLink key={l.href} href={l.href} className="flex min-h-12 items-center border-b border-line transition-colors hover:text-accent">
                {l.label}
              </NavLink>
            ))}
            {user ? (
              <div className="account-rows flex flex-col pt-4 md:hidden">
                {identity}
                {accountLinks}
                {signOutButton("account-row")}
              </div>
            ) : (
              <NavLink href="/sign-in" className="flex min-h-12 items-center transition-colors hover:text-accent">{copy.nav.signIn}</NavLink>
            )}
          </nav>
        </details>
      </div>
    </header>
  );
}
