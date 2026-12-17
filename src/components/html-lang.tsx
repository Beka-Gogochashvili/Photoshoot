"use client";

import { useEffect } from "react";

/** The root <html lang> is static (outside Suspense); this keeps it in step with the language cookie. */
export function HtmlLang({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
