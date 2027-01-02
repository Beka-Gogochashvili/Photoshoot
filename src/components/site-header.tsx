import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { setLocale } from "@/app/actions";
import { AccountButton, AccountDrawer } from "@/components/account-drawer";
import { AuthDialog } from "@/components/auth-dialog";
import { locales } from "@/i18n/config";
import { Logo } from "@/components/logo";
import { searchFormProps } from "@/components/cinema/hero-search";
import { NavLink } from "@/components/nav-link";
import { NavSearch } from "@/components/nav-search";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { getUser, googleEnabled } from "@/lib/auth";
import { getI18n } from "@/lib/locale";

const languageNames = { ka: "KA", en: "EN" } as const;
const fullNames = { ka: "ქართული", en: "English" } as const;

const profileIcon = <><circle cx="12" cy="7.75" r="4" /><path d="M4.25 20.5c.5-4.1 3.7-6.25 7.75-6.25s7.25 2.15 7.75 6.25" /></>;
const heartIcon = <path d="M12 20.25S3.75 15.4 3.75 9.2A4.45 4.45 0 0 1 12 6.9a4.45 4.45 0 0 1 8.25 2.3c0 6.2-8.25 11.05-8.25 11.05Z" />;
const photoIcon = <><rect x="3.75" y="4.75" width="16.5" height="14.5" rx="2" /><circle cx="8.75" cy="9.5" r="1.5" /><path d="m4 16.5 4.5-4 3.5 3 3.5-3.5 4.5 4" /></>;
const panelIcon = <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9.5h16M10 9.5V20" /></>;
const checkIcon = <path d="m5 12.5 4.5 4.5L19 7.5" />;
const calendarIcon = <><rect x="4" y="5.25" width="16" height="15" rx="2" /><path d="M4 10h16M8.25 3v4M15.75 3v4" /></>;
const houseIcon = <path d="M4 10.5 12 4l8 6.5V20H4ZM12 11v5.5M9.25 13.75h5.5" />;
const helpIcon = <><circle cx="12" cy="12" r="8.75" /><path d="M9.5 9.75a2.5 2.5 0 1 1 3.6 2.25c-.75.4-1.1.9-1.1 1.75M12 16.5v.25" /></>;
const globeIcon = <><circle cx="12" cy="12" r="8.75" /><path d="M3.25 12h17.5M12 3.25c-5 5-5 12.5 0 17.5 5-5 5-12.5 0-17.5" /></>;

const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);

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
  const [i18n, user] = await Promise.all([getI18n(), getUser()]);
  const { locale, copy } = i18n;
  const { signOut, pending, signOutFailed, account } = copy.auth;
  const avatar = (size: number) => (user?.image
    ? <Image src={user.image} alt="" width={size} height={size} unoptimized referrerPolicy="no-referrer" className="size-full object-cover" />
    : <Icon>{profileIcon}</Icon>);
  // Signed out: an outlined pill with its name, only the icon on phones. Signed in: the person's picture.
  const accountButton = (
    <AccountButton label={account} className={user ? "avatar-btn" : "sign-in inline-flex min-h-11 items-center"}>
      {user ? <span className="avatar">{avatar(38)}</span> : <><Icon>{profileIcon}</Icon><span>{copy.nav.signIn}</span></>}
    </AccountButton>
  );
  const other = locale === "ka" ? "en" : "ka";
  const rows = [
    ...(user ? [["/account", copy.account.profile, profileIcon], ["/account/favorites", copy.account.favorites, heartIcon], ["/account/bookings", copy.account.bookings, calendarIcon], ["/account/photos", copy.photos.title, photoIcon]] as const : []),
    ...(user?.role === "admin" ? [["/admin/photos", copy.photos.review, checkIcon], ["/admin", copy.admin.title, panelIcon]] as const : []),
    ["/hosts", copy.nav.listSpace, houseIcon],
    ["/#how", copy.nav.help, helpIcon],
  ] as const;
  const links = [
    { href: "/spaces", label: copy.nav.explore },
    { href: "/#collections", label: copy.nav.collections },
  ];

  return (
    <>
      <header className="site-header flex items-center justify-between gap-4 border-b border-line px-pad text-[14px] lg:text-[16px]">
        <NavLink href="/" className="site-wordmark inline-flex min-h-11 items-center leading-none">
          <Logo />
        </NavLink>

        <NavSearch start={copy.nav.startSearch} close={copy.nav.closeSearch} {...searchFormProps(i18n)} />

        {/* Logo at the left; links and controls together at the right. How it works and For hosts are in the account drawer. Spacing in globals.css (the home page's header: nav.css). */}
        <nav aria-label={copy.nav.main} className="site-nav hidden items-center lg:flex">
          {links.map((l) => (
            <NavLink key={l.href} href={l.href} className="nav-link inline-flex min-h-11 items-center transition-colors hover:text-accent">
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="site-tools hidden items-center lg:flex">
          <ThemeToggle label={copy.nav.theme} />
          <LanguageSwitch label={copy.nav.language} locale={locale} />
          {accountButton}
        </div>

        {/* Phones and tablets: languages, theme and account stay visible; the links fold into a disclosure menu (no JS). */}
        <div className="site-tools-small -mr-2 flex items-center lg:hidden">
          <LanguageSwitch label={copy.nav.language} locale={locale} />
          <ThemeToggle label={copy.nav.theme} />
          {accountButton}
          <details data-pop className="nav-menu">
            <summary aria-label={copy.nav.menu} className="flex size-11 cursor-pointer list-none items-center justify-center">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M3 6.5h18M3 12h18M3 17.5h18" />
              </svg>
            </summary>
            <nav aria-label={copy.nav.main} className="absolute inset-x-0 top-full z-30 flex flex-col border-y border-line bg-bg px-pad py-2 text-base">
              {[...links, { href: "/#search", label: copy.nav.search }].map((l) => (
                <NavLink key={l.href} href={l.href} className="flex min-h-12 items-center border-b border-line transition-colors last:border-b-0 hover:text-accent">
                  {l.label}
                </NavLink>
              ))}
              {/* Phones: the theme switch moves here when the header's search takes its place (nav.css). */}
              <div className="menu-theme hidden min-h-12 items-center justify-between border-t border-line"><span aria-hidden="true">{copy.nav.theme}</span><ThemeToggle label={copy.nav.theme} /></div>
            </nav>
          </details>
        </div>
      </header>
      {/* A new key closes the drawer when someone signs in or out. */}
      <AccountDrawer key={user?.email ?? ""} label={account} close={copy.nav.close}>
        <div className="drawer-who">
          <span className="avatar">{avatar(48)}</span>
          <div className="min-w-0 leading-snug [overflow-wrap:anywhere]">
            <p className="text-[15px]">{user?.name || account}</p>
            {user && <p className="mt-1 text-[13px] opacity-70">{user.email}</p>}
          </div>
        </div>
        {!user && (
          <div className="drawer-enter">
            <Link href="/sign-in">{copy.nav.signIn}</Link>
            <Link href="/sign-up">{copy.nav.signUp}</Link>
          </div>
        )}
        <ul>
          {rows.map(([href, label, icon]) => <li key={href}><Link href={href} className="drawer-row"><Icon>{icon}</Icon>{label}</Link></li>)}
          <li>
            <form action={setLocale}>
              <button type="submit" name="locale" value={other} lang={other} className="drawer-row"><Icon>{globeIcon}</Icon>{fullNames[other]}</button>
            </form>
          </li>
        </ul>
        {user && <SignOutButton label={signOut} pendingLabel={pending} failed={signOutFailed} className="drawer-out" />}
      </AccountDrawer>
      {!user && <AuthDialog copy={copy.auth} close={copy.nav.close} google={googleEnabled} />}
    </>
  );
}
