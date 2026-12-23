/** Only same-site paths, so a crafted ?next= can't send people to another site. Parsed the way browsers do ("/\t/x.com" is another site). */
export function safeNext(raw: unknown) {
  if (typeof raw !== "string" || !raw.startsWith("/")) return "/";
  const base = "http://same.site";
  return URL.canParse(raw, base) && new URL(raw, base).origin === base ? raw : "/";
}
