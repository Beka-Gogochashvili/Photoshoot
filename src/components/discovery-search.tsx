"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import type { DateTimeCopy } from "@/components/hero-date-time";
import { openDialog } from "@/components/spaces/open-dialog";
import { SpaceDate } from "@/components/spaces/space-date";

type Option = { value: string; label: string };
export type Choice = { label: string; value: string; options: Option[] };
type Trip = { date?: string; start?: string; end?: string };
type Hidden = [string, string][];

const SHEET = "sp-sheet";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="sp-icon" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const glass = <path d="m20 20-4.6-4.6M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />;

function Field({ id, label, icon, children }: { id: string; label: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="sp-field">
      {icon && <Icon>{icon}</Icon>}
      <div><label htmlFor={id}>{label}</label>{children}</div>
    </div>
  );
}
const Select = ({ id, name, value, options }: { id: string; name: string } & Omit<Choice, "label">) => (
  <select id={id} name={name} defaultValue={value} className="sp-control">{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
);
const Keep = ({ hidden }: { hidden: Hidden }) => hidden.map(([k, v], i) => <input key={`${k}-${i}`} type="hidden" name={k} value={v} />);

/** Place, date and type at the top of /spaces. A GET form: every choice lives in the address. `hidden` carries the other filters. */
export function DiscoverySearch({ label, submit, where, when, kind, trip, hidden }: { label: string; submit: string; where: Choice; when: DateTimeCopy; kind: Choice; trip: Trip; hidden: Hidden }) {
  return (
    <Form action="/spaces" scroll={false} aria-label={label} className="sp-search">
      <Keep hidden={hidden} />
      <Field id="sp-where" label={where.label} icon={<><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>}><Select id="sp-where" name="district" {...where} /></Field>
      <Field id="sp-when" label={when.label} icon={<><rect x="4" y="5.25" width="16" height="15" rx="2" /><path d="M4 10h16M8.25 3v4M15.75 3v4" /></>}><SpaceDate id="sp-when" initial={trip} copy={when} /></Field>
      <Field id="sp-kind" label={kind.label} icon={<><path d="M4 8.25h3.5L9 5.75h6l1.5 2.5H20V19H4Z" /><circle cx="12" cy="13.25" r="3.25" /></>}><Select id="sp-kind" name="type" {...kind} /></Field>
      <button type="submit" aria-label={submit} className="sp-submit"><Icon>{glass}</Icon></button>
    </Form>
  );
}

/** Phones: what is being searched, in place of the panel above. Opens the dialog below. */
export const SearchSummary = ({ label, lines }: { label: string; lines: [string, string] }) => (
  <button type="button" aria-haspopup="dialog" aria-label={`${label}: ${lines.join(", ")}`} onClick={() => openDialog(document.getElementById(SHEET) as HTMLDialogElement)} className="sp-summary">
    <Icon>{glass}</Icon><span><b>{lines[0]}</b><small>{lines[1]}</small></span>
  </button>
);

/** Every choice in one dialog, a bottom sheet on phones. `children`: price and amenities, when the listings have them. */
export function FilterSheet({ copy, selects, when, trip, hidden, reset, children }: {
  copy: { title: string; close: string; apply: string };
  selects: ({ name: string } & Choice)[];
  when: DateTimeCopy;
  trip: Trip;
  hidden: Hidden;
  reset: ReactNode;
  children?: ReactNode;
}) {
  const [where, ...rest] = selects;
  const pick = (c: (typeof selects)[number]) => <Field key={c.name} id={`sheet-${c.name}`} label={c.label}><Select id={`sheet-${c.name}`} {...c} /></Field>;
  return (
    <dialog id={SHEET} aria-labelledby="sp-sheet-title" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} className="sp-dialog sp-sheet">
      <Form action="/spaces" scroll={false} onSubmit={(e) => e.currentTarget.closest("dialog")!.close()} className="sp-sheet-form">
        <div className="sp-sheet-head">
          <h2 id="sp-sheet-title">{copy.title}</h2>
          <button type="button" aria-label={copy.close} onClick={(e) => e.currentTarget.closest("dialog")!.close()} className="sp-close"><Icon><path d="m6 6 12 12M18 6 6 18" /></Icon></button>
        </div>
        <div className="sp-sheet-body">
          <Keep hidden={hidden} />
          {pick(where)}
          <Field id="sheet-when" label={when.label}><SpaceDate id="sheet-when" initial={trip} copy={when} /></Field>
          {rest.map(pick)}
          {children}
        </div>
        <div className="sp-sheet-foot">{reset}<button type="submit" className="sp-apply">{copy.apply}</button></div>
      </Form>
    </dialog>
  );
}

/** Disclosure menus on every page (`details[data-pop]`): close on outside click, Escape, a link inside, and after the URL changes. */
export function PopoverDismiss() {
  const query = useSearchParams().toString();
  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>("details[data-pop][open]").forEach((d) => (d.open = false));
  }, [query]);
  useEffect(() => {
    const close = (keep?: Node | null) =>
      document.querySelectorAll<HTMLDetailsElement>("details[data-pop][open]").forEach((d) => {
        if (!keep || !d.contains(keep) || (keep as Element).closest?.("a")) d.open = false;
      });
    const onClick = (e: MouseEvent) => close(e.target as Node);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const open = document.querySelector<HTMLDetailsElement>("details[data-pop][open]");
      if (!open) return;
      close();
      open.querySelector("summary")?.focus();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  // Only one menu open at a time.
  useEffect(() => {
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (d.matches?.("details[data-pop]") && d.open)
        document.querySelectorAll<HTMLDetailsElement>("details[data-pop][open]").forEach((o) => o !== d && (o.open = false));
    };
    document.addEventListener("toggle", onToggle, true);
    return () => document.removeEventListener("toggle", onToggle, true);
  }, []);
  return null;
}
