import { HeroSearchForm } from "@/components/hero-search-form";
import type { Search } from "@/components/locations";
import type { I18n } from "@/lib/locale";
import { filterOptions } from "@/modules/spaces/repository";

/** The hero search: submits to /spaces with the same query params; guests is set on /spaces and kept here if present. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  const options = filterOptions();
  return (
    <HeroSearchForm
      search={search}
      types={[["", s.anyType], ...options.types.map((t) => [t.slug, tx(t.label)] as const)]}
      locations={[["", options.demo ? copy.demo.anyLocation : s.anyLocation], ...options.locations.map((d) => [d.slug, tx(d.label)] as const)]}
      copy={{ label: s.label, type: s.type, location: s.location, typeAsk: s.typeAsk, locationAsk: s.locationAsk, dateAsk: s.dateAsk, submit: s.submit, open: s.open, back: s.back, close: copy.nav.close }}
      dateCopy={{ ...copy.calendar, label: s.date, anyDate: s.selectDate, note: copy.search.availabilityNote, months: copy.landing.months, days: copy.landing.days, weekdays: copy.detail.weekdays }}
    />
  );
}
