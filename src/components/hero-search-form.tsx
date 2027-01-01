"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { DateTimeChoice, HeroDateTime, useDateTime, type DateTimeCopy } from "@/components/hero-date-time";
import type { Search } from "@/components/locations";
import { tbilisiNow } from "@/lib/tbilisi-now";

/** Value and name, the "any" choice first. */
type Options = (readonly [value: string, name: string])[];
type Copy = { label: string; type: string; location: string; submit: string; open: string; back: string; close: string };
type Field = "type" | "district";

const FORM = "hero-search";
const SHEET = "hero-sheet";
/** Opens the sheet without this page's scripts, in browsers that know the attributes; React has no types for them yet. */
const NATIVE = { command: "show-modal", commandfor: SHEET };

/** The browser may have filled the fields by itself: Back and a reload restore them, and someone can be faster than this script. */
const read = (form: HTMLFormElement | null) => {
  const value = (name: Field) => (form!.elements.namedItem(name) as HTMLSelectElement).value;
  return { type: value("type"), district: value("district") };
};

const Stroke = ({ d, className }: { d: string; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/** One search field: the label sits on top, the control covers the whole field so a tap anywhere opens it. */
function BarField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="ch-field">
      <span className="ch-label">{label}</span>
      {children}
      <svg aria-hidden="true" viewBox="0 0 9 6" className="ch-chevron" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 1l3.5 3.5L8 1" /></svg>
    </label>
  );
}

/**
 * The search bar, and on phones one button that opens the same search as a bottom sheet. There is one form: the sheet writes into the
 * bar's own fields (hidden on phones) and its button submits that form, so both send the same values. Closing keeps what was chosen.
 */
export function HeroSearchForm({ search, types, locations, copy, dateCopy }: { search: Search; types: Options; locations: Options; copy: Copy; dateCopy: DateTimeCopy }) {
  const form = useRef<HTMLFormElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState({ type: search.type ?? "", district: search.district ?? "" });
  const dateTime = useDateTime(search, dateCopy);
  // What the sheet shows: everything, or the choices of one row. `from`: the row it came back from.
  const [view, setView] = useState<{ at: null | Field; from?: string } | { at: "date"; now: ReturnType<typeof tbilisiNow> }>({ at: null });

  const sync = () => setChosen(read(form.current));
  const choose = (name: Field, value: string) => {
    (form.current!.elements.namedItem(name) as HTMLSelectElement).value = value;
    sync();
    setView({ at: null, from: name });
  };
  const back = () => setView({ at: null, from: view.at ?? undefined });

  const open = () => {
    const page = document.documentElement;
    page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
    sync();
    setView({ at: null });
    if (!sheet.current!.open) sheet.current!.showModal();
  };

  useEffect(() => {
    const s = sheet.current!;
    setChosen(read(form.current));
    // The bar takes over on a wider screen. Next keeps a page you leave mounted but hidden: an open sheet would hold the scroll lock there.
    const wide = matchMedia("(width > 760px)");
    const close = () => s.close();
    wide.addEventListener("change", close);
    return () => { wide.removeEventListener("change", close); close(); };
  }, []);

  // Focus follows the view: to the current choice, and back to the row it was opened from. The calendar takes it by itself.
  useEffect(() => {
    if (!sheet.current!.open) return;
    body.current!.scrollTop = 0;
    if (view.at === "date") return;
    const to = view.at ? '[aria-pressed="true"]' : view.from && `[data-row="${view.from}"]`;
    if (to) body.current!.querySelector<HTMLElement>(to)?.focus();
  }, [view]);

  const nameOf = (options: Options, value: string) => options.find(([v]) => v === value)?.[1] ?? options[0][1];
  const rows = [
    { at: "type" as const, label: copy.type, value: nameOf(types, chosen.type), set: !!chosen.type },
    { at: "district" as const, label: copy.location, value: nameOf(locations, chosen.district), set: !!chosen.district },
    { at: "date" as const, label: dateCopy.label, value: [dateTime.day || dateCopy.anyDate, dateTime.times].filter(Boolean).join(", "), set: !!(dateTime.day || dateTime.times) },
  ];
  const summary = rows.filter((r) => r.set).map((r) => r.value).join(" · ");
  const field = view.at === "type" || view.at === "district" ? view.at : null;

  return (
    <>
      <form ref={form} id={FORM} action="/spaces" aria-label={copy.label} onChange={sync} onSubmit={() => sheet.current!.close()} className="ch-search">
        <BarField label={copy.type}>
          <select name="type" defaultValue={search.type ?? ""} className="ch-control">{types.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
        </BarField>
        <BarField label={copy.location}>
          <select name="district" defaultValue={search.district ?? ""} className="ch-control">{locations.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
        </BarField>
        <HeroDateTime value={dateTime} copy={dateCopy} />
        {search.guests && <input type="hidden" name="guests" value={search.guests} />}
        <button type="submit" className="ch-submit">
          {copy.submit}
          <svg aria-hidden="true" viewBox="0 0 16 7" className="ch-arrow" fill="none" stroke="currentColor"><path d="M0 3.5h15M12 .5l3.2 3L12 6.5" /></svg>
        </button>
      </form>

      <button type="button" aria-haspopup="dialog" onClick={open} className="sx-trigger" {...NATIVE}>
        <span>
          <Stroke d="m20 20-4.6-4.6M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
          <span className="sx-summary">{summary || copy.open}</span>
        </span>
      </button>
      <dialog
        ref={sheet}
        id={SHEET}
        aria-labelledby="sx-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onCancel={(e: SyntheticEvent) => { if (view.at) { e.preventDefault(); back(); } }} // Escape and the phone's Back step out of a list first
        onClose={() => setView({ at: null })}
        className="sx"
      >
        <div className="sx-panel">
          <div className="sx-head">
            {view.at && <button type="button" onClick={back} aria-label={copy.back} className="sx-round"><Stroke d="m14.5 5-7 7 7 7" /></button>}
            <h2 id="sx-title" className="sx-title">{view.at ? rows.find((r) => r.at === view.at)!.label : copy.label}</h2>
            <form method="dialog"><button aria-label={copy.close} className="sx-round"><Stroke d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></button></form>
          </div>
          <div ref={body} className="sx-body">
            {!view.at && rows.map((r) => (
              <button key={r.at} type="button" data-row={r.at} onClick={() => setView(r.at === "date" ? { at: r.at, now: tbilisiNow() } : { at: r.at })} className="sx-row">
                <span><small>{r.label}</small>{r.value}</span>
                <Stroke d="m9 5 7 7-7 7" />
              </button>
            ))}
            {field && (field === "type" ? types : locations).map(([v, name]) => (
              <button key={v} type="button" aria-pressed={v === chosen[field]} onClick={() => choose(field, v)} className="sx-row sx-option">
                {name}
                {v === chosen[field] && <Stroke d="m5 12.5 4.5 4.5L19 7.5" />}
              </button>
            ))}
            {view.at === "date" && <div className="sx-date"><DateTimeChoice value={dateTime} now={view.now} copy={dateCopy} onDone={back} /></div>}
          </div>
          {!view.at && <div className="sx-foot"><button type="submit" form={FORM} className="sx-submit">{copy.submit}</button></div>}
        </div>
      </dialog>
    </>
  );
}
