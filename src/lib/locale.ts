import type { Locale, LocalizedText } from "@/i18n/config";
import en from "@/i18n/dictionaries/en.json";

/**
 * English-only preview. Localized routing (/ka, /en) is deferred, not removed:
 * see src/i18n (dictionaries + proxy.deferred.ts). When it comes back, these two
 * exports are replaced by the route's locale and getDictionary(locale).
 */
export const locale: Locale = "en";
export const copy = en;

export const tx = (text: LocalizedText) => text[locale];
