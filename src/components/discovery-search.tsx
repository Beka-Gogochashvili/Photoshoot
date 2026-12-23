"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DateField } from "@/components/date-field";

type Option = { value: string; label: string };
type Labels = {
  label: string; location: string; date: string; anyDate: string; type: string; guests: string;
  submit: string;
};

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 16 9" className="ds-chevron" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="m1 1 7 7 7-7" />
  </svg>
);

function Select({ label, name, value, options, disabled }: { label: string; name: string; value: string; options: Option[]; disabled?: boolean }) {
  return (
    <label className="ds-field">
      <span className="sr-only">{label}</span>
      <span className="ds-value-row">
        <select name={name} defaultValue={value} disabled={disabled} className="ds-value">
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Chevron />
      </span>
    </label>
  );
}

/**
 * Discovery search bar. A GET form, so every choice lives in the URL (refresh, share, back/forward).
 * `hidden` carries the other active filters (style, price, amenities, sort) so a new search keeps them.
 * Fields carry no visible captions: the placeholder values name them, and screen readers get the label.
 * Below 48rem the fields fold into a two-line summary that expands.
 */
export function DiscoverySearch({ labels, summary, district, type, guests, date, hidden, noteId }: {
  labels: Labels;
  summary: [string, string];
  district: { value: string; options: Option[] };
  type: { value: string; options: Option[] };
  /** `disabled` when listings carry no capacity (demo listings): kept in place, not applied. */
  guests: { value: string; options: Option[]; disabled?: boolean };
  date?: string;
  hidden: [string, string][];
  noteId: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Form action="/spaces" aria-label={labels.label} className="ds-search" data-open={open || undefined}>
      {hidden.map(([k, v], i) => <input key={`${k}-${i}`} type="hidden" name={k} value={v} />)}
      <button type="button" className="ds-summary" aria-expanded={open} aria-controls="ds-fields" onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="ds-pin" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.3" />
        </svg>
        <span className="ds-summary-text"><span>{summary[0]}</span><span>{summary[1]}</span></span>
        <Chevron />
      </button>
      <div id="ds-fields" className="ds-fields">
        <Select label={labels.location} name="district" {...district} />
        <label className="ds-field">
          <span className="sr-only">{labels.date}</span>
          <span className="ds-value-row">
            <DateField name="date" defaultValue={date} placeholder={labels.anyDate} describedBy={noteId} className="ds-value" placeholderClassName="ds-value" />
            <Chevron />
          </span>
        </label>
        <Select label={labels.type} name="type" {...type} />
        <Select label={labels.guests} name="guests" {...guests} />
      </div>
      <button type="submit" className="ds-submit">{labels.submit}</button>
    </Form>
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
