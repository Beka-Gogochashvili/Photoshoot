import type { Metadata } from "next";
import { Cormorant_Garamond, Newsreader, Noto_Sans, Noto_Serif } from "next/font/google";
import Script from "next/script";
import { Suspense, type ReactNode } from "react";
import { preload } from "react-dom";
import { SiteFooter } from "@/components/site-footer";
import { SmoothScroll } from "@/components/cinema/smooth-scroll";
import { PopoverDismiss } from "@/components/discovery-search";
import { HtmlLang } from "@/components/html-lang";
import { LinkNavigationTracker } from "@/components/open-at-top";
import { SiteHeader } from "@/components/site-header";
import { themeScript } from "@/components/theme-toggle";
import { defaultLocale } from "@/i18n/config";
import { getI18n } from "@/lib/locale";
import "./globals.css";
import "./styles/look.css";
import "./styles/hero.css";
import "./styles/search-sheet.css";
import "./styles/capture.css";
import "./styles/collections.css";
import "./styles/discover.css";
import "./styles/shots.css";
import "./styles/shot-gallery.css";
import "./styles/shot-viewer.css";
import "./styles/spaces.css";
import "./styles/spaces-bar.css";
import "./styles/spaces-map.css";
import "./styles/nav.css";

/** Latin headings and interface text. Georgian comes from the self-hosted faces in globals.css, preloaded below only on Georgian pages.
 *  `subsets` only picks what is preloaded: the other ranges still load when a page uses them. */
const serifLatin = Noto_Serif({ variable: "--font-noto-serif", subsets: ["latin"] });
const sansLatin = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin"] });

/** Only the home booking planner (hidden in demo mode) still uses this face, so it loads on demand, never up front. */
const editorial = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  preload: false,
});

/** The listing voice: wordmark, listing names, /spaces and the detail pages; variable weight and optical size. */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: { default: "FrameSpot · Photo & video spaces in Tbilisi", template: "%s · FrameSpot" },
  description: "Book distinctive spaces for photo and video shoots in Tbilisi, by the hour.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the head script may set data-theme before React hydrates.
    // data-scroll-behavior: lets Next switch off CSS smooth scrolling while it resets scroll on navigation.
    // With smooth on, its jump to the top animates, and Next falls back to the page's first element.
    <html lang={defaultLocale} data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning className={`${serifLatin.variable} ${sansLatin.variable} ${editorial.variable} ${newsreader.variable}`}>
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to <body> before hydration. */}
      <body className="min-h-screen" suppressHydrationWarning>
        {/* Inline and before hydration, so the saved theme applies before first paint. */}
        <Script id="theme" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Suspense fallback={null}>
          <Frame>{children}</Frame>
        </Suspense>
      </body>
    </html>
  );
}

/** Reads the language cookie, so it renders per request inside the Suspense above. */
async function Frame({ children }: { children: ReactNode }) {
  const { locale, copy } = await getI18n();
  if (locale === "ka") for (const face of ["serif", "sans"]) preload(`/fonts/noto-${face}-georgian-v1.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <div lang={locale} className="flex min-h-screen flex-col">
      <HtmlLang locale={locale} />
      <LinkNavigationTracker />
      <PopoverDismiss />
      <SmoothScroll />
      <a href="#main" className="skip-link">{copy.nav.skip}</a>
      {/* On the home page this block floats over the hero photo (see styles/nav.css). */}
      <div className="site-top bg-bg text-fg">
        <p className="flex min-h-7 items-center justify-center px-pad py-1 text-center text-xs text-fg-muted">{copy.preview}</p>
        <SiteHeader />
      </div>
      <main id="main" tabIndex={-1} className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
