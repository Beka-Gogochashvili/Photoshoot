export const locales = ["ka", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ka";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

/** Text stored in both languages (listing titles, taxonomy labels, etc.). */
export type LocalizedText = Record<Locale, string>;

export const t = (text: LocalizedText, locale: Locale) => text[locale] ?? text.en;
