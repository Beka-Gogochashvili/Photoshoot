import type { Metadata } from "next";
import { Cormorant_Garamond, Newsreader, Noto_Sans, Noto_Sans_Georgian, Noto_Serif, Noto_Serif_Georgian } from "next/font/google";
import Script from "next/script";
import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { HtmlLang } from "@/components/html-lang";
import { LinkNavigationTracker } from "@/components/open-at-top";
import { SiteHeader } from "@/components/site-header";
import { themeScript } from "@/components/theme-toggle";
import { defaultLocale } from "@/i18n/config";
import { getI18n } from "@/lib/locale";
import "./globals.css";

const serif = Noto_Serif_Georgian({
  variable: "--font-noto-serif-georgian",
  subsets: ["georgian", "latin"],
  axes: ["wdth"],
});

const sans = Noto_Sans_Georgian({
  variable: "--font-noto-sans-georgian",
  subsets: ["georgian", "latin"],
});

/** Latin headings and interface text; Georgian characters fall through to the Noto Georgian faces above. */
const serifLatin = Noto_Serif({ variable: "--font-noto-serif", subsets: ["latin", "latin-ext"], axes: ["wdth"] });
const sansLatin = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin", "latin-ext"] });

/** Latin editorial headings; Georgian characters fall through to Noto Serif Georgian. */
const editorial = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

/** Hero, navigation and wordmark serif (matched to the approved hero board); variable weight and optical size. */
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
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
    <html lang={defaultLocale} data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning className={`${serif.variable} ${sans.variable} ${serifLatin.variable} ${sansLatin.variable} ${editorial.variable} ${newsreader.variable}`}>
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
  return (
    <div lang={locale} className="flex min-h-screen flex-col">
      <HtmlLang locale={locale} />
      <LinkNavigationTracker />
      {/* On the home page this block floats over the hero photo (see .site-top in globals.css). */}
      <div className="site-top bg-bg text-fg">
        <p className="flex min-h-7 items-center justify-center px-pad py-1 text-center text-xs text-fg-muted">{copy.preview}</p>
        <SiteHeader />
      </div>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
