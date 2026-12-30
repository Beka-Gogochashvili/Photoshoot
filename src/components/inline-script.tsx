"use client";

/** A script that runs while the browser reads the page, before React. Plain text on the client, where React would warn about it. */
export function InlineScript({ html }: { html: string }) {
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}
