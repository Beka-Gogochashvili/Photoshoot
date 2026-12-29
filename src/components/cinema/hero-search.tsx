import type { ReactNode } from "react";
import { HeroDateTime } from "@/components/hero-date-time";
import type { Search } from "@/components/locations";
import type { I18n } from "@/lib/locale";
import { filterOptions } from "@/modules/spaces/repository";

const Arrow = () => (
  <svg aria-hidden="true" viewBox="0 0 16 7" className="ch-arrow" fill="none" stroke="currentColor">
    <path d="M0 3.5h15M12 .5l3.2 3L12 6.5" />
  </svg>
);

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 9 6" className="ch-chevron" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M1 1l3.5 3.5L8 1" />
  </svg>
);

/** One search field: the label sits on top, the control covers the whole field so a tap anywhere opens it. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="ch-field">
      <span className="ch-label">{label}</span>
      {children}
    </label>
  );
}

/** The hero search: submits to /spaces with the same query params; guests is set on /spaces and kept here if present. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  const options = filterOptions();
  return (
    <form action="/spaces" aria-label={s.label} className="ch-search">
      <Field label={s.type}>
        <select name="type" defaultValue={search.type ?? ""} className="ch-control">
          <option value="">{s.anyType}</option>
          {options.types.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <Field label={s.location}>
        <select name="district" defaultValue={search.district ?? ""} className="ch-control">
          <option value="">{options.demo ? copy.demo.anyLocation : s.anyLocation}</option>
          {options.locations.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
        </select>
        <Chevron />
      </Field>
      <HeroDateTime
        date={search.date}
        start={search.start}
        end={search.end}
        copy={{ ...copy.calendar, label: s.date, anyDate: s.selectDate, note: copy.search.availabilityNote, months: copy.landing.months, days: copy.landing.days, weekdays: copy.detail.weekdays }}
      />
      {search.guests && <input type="hidden" name="guests" value={search.guests} />}
      <button type="submit" className="ch-submit">
        {s.submit}
        <Arrow />
      </button>
    </form>
  );
}
