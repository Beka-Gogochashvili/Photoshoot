"use client";

import Form from "next/form";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { openDialog } from "@/components/spaces/open-dialog";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);

/**
 * The row of /spaces that stays under the header (spaces-bar.css): keywords, the current search and the filters.
 * `hidden` carries the other active params, so new keywords keep them. The two buttons open the page's one dialog, `sheetId`.
 */
export function SpacesBar({ labels, q, hidden, summary, filterCount, sheetId, children }: {
  labels: { keyword: string; keywordHint: string; keywordClear: string; changeSearch: string; filters: string };
  q?: string;
  hidden: [string, string][];
  summary: string;
  filterCount: number;
  sheetId: string;
  children?: ReactNode;
}) {
  const [words, setWords] = useState(q ?? "");
  const [applied, setApplied] = useState(q);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  // The summary repeats the big search panel above the row, so it shows only once that has scrolled away (data-past, CSS).
  useEffect(() => {
    const el = bar.current!;
    const observer = new IntersectionObserver(([entry]) => el.toggleAttribute("data-past", !entry.isIntersecting), { rootMargin: `-${el.getBoundingClientRect().height + 72}px 0px 0px` });
    observer.observe(el.previousElementSibling!);
    return () => observer.disconnect();
  }, []);
  // The address changed by another way (Back, "clear filters"): show its keywords.
  if (applied !== q) {
    setApplied(q);
    setWords(q ?? "");
  }
  const openSheet = () => openDialog(document.getElementById(sheetId) as HTMLDialogElement);
  const clear = () => {
    flushSync(() => setWords("")); // the form is read right below
    input.current!.focus();
    if (q) input.current!.form!.requestSubmit();
  };
  return (
    <div ref={bar} className="sb-bar">
      <Form action="/spaces" role="search" scroll={false} className="sb-words">
        {hidden.map(([k, v], i) => <input key={`${k}-${i}`} type="hidden" name={k} value={v} />)}
        <Icon><circle cx="10.5" cy="10.5" r="6.25" /><path d="m15.25 15.25 5 5" /></Icon>
        {/* No name while empty, so the address never ends in "?q=". */}
        <input ref={input} type="text" name={words.trim() ? "q" : undefined} value={words} onChange={(e) => setWords(e.target.value)} aria-label={labels.keyword} placeholder={labels.keywordHint} maxLength={80} enterKeyHint="search" autoComplete="off" className="sb-input" />
        {words && <button type="button" aria-label={labels.keywordClear} onClick={clear} className="sb-clear"><Icon><path d="m7 7 10 10M17 7 7 17" /></Icon></button>}
      </Form>
      <button type="button" aria-haspopup="dialog" aria-label={`${labels.changeSearch}: ${summary}`} onClick={openSheet} className="sb-summary"><span>{summary}</span></button>
      <button type="button" aria-haspopup="dialog" aria-label={filterCount ? `${labels.filters}: ${filterCount}` : labels.filters} onClick={openSheet} className="sb-filters">
        <Icon><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="13" cy="17" r="2" /></Icon>
        <span>{labels.filters}</span>
        {filterCount > 0 && <b aria-hidden="true">{filterCount}</b>}
      </button>
      {children}
    </div>
  );
}
