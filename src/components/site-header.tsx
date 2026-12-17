import Link from "next/link";
import { setLocale } from "@/app/actions";
import { locales } from "@/i18n/config";
import { getI18n } from "@/lib/locale";

const languageNames = { ka: "ქართ", en: "EN" } as const;

export async function SiteHeader() {
  const { locale, copy } = await getI18n();

  return (
    <header className="relative z-10 flex h-16 items-center justify-between gap-3 px-pad sm:gap-6 md:h-20">
      <Link href="/" className="display text-[22px] sm:text-[26px] md:text-[30px]">
        FrameSpot
      </Link>
      <div className="flex items-center gap-3 text-[15px] sm:gap-5 md:gap-9">
        <Link href="/#search" className="inline-flex min-h-11 items-center whitespace-nowrap underline-offset-6 hover:underline">
          {copy.nav.findSpace}
        </Link>
        <form action={setLocale} aria-label={copy.nav.language} className="flex items-center">
          {locales.map((l, i) => (
            <span key={l} className="flex items-center">
              {i > 0 && <span aria-hidden="true" className="h-4 w-px bg-rule" />}
              <button
                type="submit"
                name="locale"
                value={l}
                lang={l}
                aria-pressed={l === locale}
                className={`min-h-11 min-w-9 px-1 sm:min-w-11 sm:px-2 ${l === locale ? "text-wine underline underline-offset-6" : "text-muted hover:text-ink"}`}
              >
                {languageNames[l]}
              </button>
            </span>
          ))}
        </form>
      </div>
    </header>
  );
}
