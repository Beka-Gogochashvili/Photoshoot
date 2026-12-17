import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { defaultLocale, hasLocale, type Locale, type LocalizedText } from "@/i18n/config";
import en from "@/i18n/dictionaries/en.json";
import ka from "@/i18n/dictionaries/ka.json";
import type { Dictionary } from "@/i18n/get-dictionary";

export const LOCALE_COOKIE = "locale";

const dictionaries: Record<Locale, Dictionary> = { en, ka };

/**
 * Language for this request, from the `locale` cookie (set by the header switch).
 * Request-time data: call it inside a <Suspense> boundary (Cache Components).
 */
export const getI18n = cache(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = value && hasLocale(value) ? value : defaultLocale;
  return {
    locale,
    copy: dictionaries[locale],
    tx: (text: LocalizedText) => text[locale] ?? text.en,
  };
});

export type I18n = Awaited<ReturnType<typeof getI18n>>;
