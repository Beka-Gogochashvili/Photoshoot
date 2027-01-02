"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { DateTimeChoice, HeroDateTime, useDateTime, type DateTimeCopy } from "@/components/hero-date-time";
import type { Search } from "@/components/locations";
import { tbilisiNow } from "@/lib/tbilisi-now";

/** Value and name, the "any" choice first. */
type Options = (readonly [value: string, name: string])[];
type Copy = { label: string; type: string; location: string; typeAsk: string; locationAsk: string; dateAsk: string; submit: string; open: string; back: string; close: string };
type Field = "type" | "district";

/** The browser may have filled the fields by itself: Back and a reload restore them, and someone can be faster than this script. */
const read = (form: HTMLFormElement | null) => {
  const value = (name: Field) => (form!.elements.namedItem(name) as HTMLSelectElement).value;
  return { type: value("type"), district: value("district") };
};

const Stroke = ({ d, className }: { d: string; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

const CAMERA = "M4.5 7.5h3L9 5h6l1.5 2.5h3A1.5 1.5 0 0 1 21 9v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9a1.5 1.5 0 0 1 1.5-1.5ZM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z";
const PIN = "M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11ZM14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0Z";
const CALENDAR = "M5.5 5.5h13A1.5 1.5 0 0 1 20 7v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5ZM4 10h16M8 3v4M16 3v4";

const Chevron = ({ className }: { className: string }) => (
  <svg aria-hidden="true" viewBox="0 0 9 6" className={className} fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 1l3.5 3.5L8 1" /></svg>
);
const Arrow = () => <svg aria-hidden="true" viewBox="0 0 16 7" className="ch-arrow" fill="none" stroke="currentColor"><path d="M0 3.5h15M12 .5l3.2 3L12 6.5" /></svg>;

/** One search field: the label sits on top, the control covers the whole field so a tap anywhere opens it. */
function BarField({ label, icon, children }: { label: string; icon: string; children: ReactNode }) {
  return (
    <label className="ch-field">
      <span className="ch-label">{label}</span>
      <Stroke d={icon} className="ch-icon" />
      {children}
      <Chevron className="ch-chevron" />
    </label>
  );
}

/**
 * The search bar, and on phones a small panel whose three fields open their choices in a bottom sheet. There is one form: the sheet writes
 * into the bar's own fields (hidden on phones) and the panel's button submits that form, so both send the same values. Closing keeps what
 * was chosen. A tap that comes before this script opens the sheet with all three rows (NATIVE).
 * The home page has it twice, in the hero and in the header (nav-search.tsx); `name` keeps their ids apart.
 */
export function HeroSearchForm({ name = "hero", search, types, locations, copy, dateCopy }: { name?: string; search: Search; types: Options; locations: Options; copy: Copy; dateCopy: DateTimeCopy }) {
  const FORM = `${name}-search`;
  const SHEET = `${name}-sheet`;
  /** Opens the sheet without this page's scripts, in browsers that know the attributes; React has no types for them yet. */
  const NATIVE = { command: "show-modal", commandfor: SHEET };
  const form = useRef<HTMLFormElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState({ type: search.type ?? "", district: search.district ?? "" });
  const dateTime = useDateTime(search, dateCopy);
  // What the sheet shows: everything, or the choices of one row. `from`: the row it came back from. `direct`: opened from a field of the
  // panel, so a choice closes the sheet instead of going back to the rows.
  const [view, setView] = useState<({ at: null | Field; from?: string } | { at: "date"; now: ReturnType<typeof tbilisiNow> }) & { direct?: boolean }>({ at: null });

  const sync = () => setChosen(read(form.current));
  const choose = (name: Field, value: string) => {
    (form.current!.elements.namedItem(name) as HTMLSelectElement).value = value;
    sync();
    back(name);
  };
  const back = (from = view.at ?? undefined) => { if (view.direct) sheet.current!.close(); else setView({ at: null, from }); };

  const look = (at: Field | "date", direct?: boolean) => setView(at === "date" ? { at, now: tbilisiNow(), direct } : { at, direct });
  const open = (at: Field | "date") => {
    const page = document.documentElement;
    page.style.setProperty("--bar", `${innerWidth - page.clientWidth}px`);
    sync();
    look(at, true);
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

  // Focus follows the view: to the current choice or day, and back to the row it was opened from.
  useEffect(() => {
    if (!sheet.current!.open) return;
    body.current!.scrollTop = 0;
    const to = view.at === "date" ? '.mc-day[tabindex="0"]' : view.at ? '[aria-pressed="true"]' : view.from && `[data-row="${view.from}"]`;
    if (to) body.current!.querySelector<HTMLElement>(to)?.focus();
  }, [view]);

  const nameOf = (options: Options, value: string) => options.find(([v]) => v === value)?.[1] ?? options[0][1];
  const rows = [
    { at: "type" as const, label: copy.type, value: nameOf(types, chosen.type), set: !!chosen.type },
    { at: "district" as const, label: copy.location, value: nameOf(locations, chosen.district), set: !!chosen.district },
    { at: "date" as const, label: dateCopy.label, value: [dateTime.day || dateCopy.anyDate, dateTime.times].filter(Boolean).join(", "), set: !!(dateTime.day || dateTime.times) },
  ];
  const fields = [
    { at: "district" as const, icon: PIN, label: copy.open, value: rows[1].value },
    { at: "type" as const, icon: CAMERA, label: copy.type, value: rows[0].value },
    // As in the bar: once picked, the hours replace the caption.
    { at: "date" as const, icon: CALENDAR, label: dateTime.times || dateCopy.label, value: dateTime.day || dateCopy.anyDate },
  ];
  const field = view.at === "type" || view.at === "district" ? view.at : null;

  return (
    <>
      <form ref={form} id={FORM} action="/spaces" aria-label={copy.label} onChange={sync} onSubmit={() => sheet.current!.close()} className="ch-search">
        <BarField label={copy.typeAsk} icon={CAMERA}>
          <select name="type" defaultValue={search.type ?? ""} className="ch-control">{types.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
        </BarField>
        <BarField label={copy.locationAsk} icon={PIN}>
          <select name="district" defaultValue={search.district ?? ""} className="ch-control">{locations.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select>
        </BarField>
        <HeroDateTime value={dateTime} copy={{ ...dateCopy, label: copy.dateAsk }} />
        {search.guests && <input type="hidden" name="guests" value={search.guests} />}
        <button type="submit" className="ch-submit">
          {copy.submit}
          <Arrow />
        </button>
      </form>

      <div role="group" aria-label={copy.label} className="sx-finder">
        {fields.map((f) => (
          <button key={f.at} type="button" aria-haspopup="dialog" onClick={() => open(f.at)} className="sx-field" {...NATIVE}>
            <Stroke d={f.icon} className="sx-icon" />
            <span><small>{f.label}</small>{f.value}</span>
            {f.at !== "date" && <Chevron className="sx-chevron" />}
          </button>
        ))}
        <button type="submit" form={FORM} className="sx-go">{copy.submit}<Arrow /></button>
      </div>
      <dialog
        ref={sheet}
        id={SHEET}
        aria-labelledby={`${SHEET}-title`}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onCancel={(e: SyntheticEvent) => { if (view.at && !view.direct) { e.preventDefault(); back(); } }} // Escape and the phone's Back step out of a list first
        className="sx"
      >
        <div className="sx-panel">
          <div className="sx-head">
            {view.at && !view.direct && <button type="button" onClick={() => back()} aria-label={copy.back} className="sx-round"><Stroke d="m14.5 5-7 7 7 7" /></button>}
            <h2 id={`${SHEET}-title`} className="sx-title">{view.at ? rows.find((r) => r.at === view.at)!.label : copy.label}</h2>
            <form method="dialog"><button aria-label={copy.close} className="sx-round"><Stroke d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></button></form>
          </div>
          <div ref={body} className="sx-body">
            {!view.at && rows.map((r) => (
              <button key={r.at} type="button" data-row={r.at} onClick={() => look(r.at)} className="sx-row">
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
            {view.at === "date" && <div className="sx-date"><DateTimeChoice value={dateTime} now={view.now} copy={dateCopy} onDone={() => back()} /></div>}
          </div>
          {!view.at && <div className="sx-foot"><button type="submit" form={FORM} className="sx-submit">{copy.submit}</button></div>}
        </div>
      </dialog>
    </>
  );
}
