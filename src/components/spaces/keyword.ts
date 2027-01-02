/** Lower case, without accents: "musica" finds "Música". */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Every word of the query stands somewhere in the texts, in any order and in either language. */
export function matchesWords(query: string, texts: string[]) {
  const all = plain(texts.join("\n"));
  return plain(query).split(/\s+/).every((word) => all.includes(word));
}

/** A keyword field's value as the address may carry it: trimmed, single spaces, at most 80 characters. */
export const cleanQuery = (raw: string | undefined) => raw?.replace(/\s+/g, " ").trim().slice(0, 80).trim() || undefined;
