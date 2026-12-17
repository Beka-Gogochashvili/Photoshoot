import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { DateField } from "@/components/date-field";
import type { Search } from "@/components/locations";
import { fmt } from "@/i18n/format";
import type { I18n } from "@/lib/locale";
import { districts, spaceTypes } from "@/modules/taxonomy/data";

const HERO_PHOTO = "/images/site/tbilisi-staircase.webp";
const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30];

export const Arrow = ({ className = "size-5" }: { className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute right-0 size-5 text-ivory" fill="none" stroke="currentColor" strokeWidth="1.4">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const control = "min-h-8 w-full appearance-none bg-transparent pr-8 text-[17px] text-ivory outline-offset-4 xl:text-[21px]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-h-[3.75rem] flex-col justify-center gap-0.5 border-b border-hairline px-5 py-2 md:odd:border-r xl:min-h-0 xl:border-0 xl:px-0 xl:py-0">
      <span className="text-[13px] text-ivory xl:text-[15px]">{label}</span>
      <span className="relative flex items-center">{children}</span>
    </label>
  );
}

/** The hero search: submits to /spaces, which filters by district, space type and guests. */
export function HeroSearch({ search, i18n }: { search: Search; i18n: I18n }) {
  const { copy, tx } = i18n;
  const s = copy.landing.search;
  const divider = <span aria-hidden="true" className="hidden h-12 w-px self-center bg-hairline xl:block" />;
  return (
    <div>
      <form
        id="search"
        action="/spaces"
        aria-label={s.label}
        className="on-dark flex scroll-mt-24 flex-col border border-[#5b5650] bg-coal/80 md:grid md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] xl:items-center xl:gap-x-10 xl:py-5 xl:pr-5 xl:pl-9"
      >
        <Field label={s.location}>
          <select name="district" defaultValue={search.district ?? ""} className={`${control} cursor-pointer`}>
            <option value="">{s.anyLocation}</option>
            {districts.map((d) => <option key={d.slug} value={d.slug}>{tx(d.label)}</option>)}
          </select>
          <Chevron />
        </Field>
        {divider}
        <Field label={s.date}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none mr-3 size-[22px] shrink-0 text-ivory" fill="none" stroke="currentColor" strokeWidth="1.3">
            <rect x="3.5" y="5" width="17" height="15" />
            <path d="M3.5 9.5h17M8 3v4M16 3v4" />
          </svg>
          <DateField name="date" defaultValue={search.date} placeholder={s.selectDate} describedBy="date-note" className={control} />
        </Field>
        {divider}
        <Field label={s.type}>
          <select name="type" defaultValue={search.type ?? ""} className={`${control} cursor-pointer ${search.type ? "" : "text-ivory/70"}`}>
            <option value="">{s.anyType}</option>
            {spaceTypes.map((t) => <option key={t.slug} value={t.slug}>{tx(t.label)}</option>)}
          </select>
          <Chevron />
        </Field>
        {divider}
        <Field label={s.guests}>
          <select name="guests" defaultValue={search.guests ?? ""} className={`${control} cursor-pointer ${search.guests ? "" : "text-ivory/70"}`}>
            <option value="">{s.anyGuests}</option>
            {GUEST_OPTIONS.map((n) => <option key={n} value={n}>{n === 1 ? s.guestOne : fmt(s.guestMany, { count: n })}</option>)}
          </select>
          <Chevron />
        </Field>
        <button
          type="submit"
          className="m-3 min-h-12 bg-action px-10 text-[16px] font-medium text-on-action transition-colors hover:bg-action-deep md:col-span-2 xl:col-span-1 xl:m-0 xl:min-h-[54px] xl:min-w-47 xl:text-[18px]"
        >
          {s.submit}
        </button>
      </form>
      <p id="date-note" className="mt-2 text-xs text-stone">{copy.search.availabilityNote}</p>
    </div>
  );
}

export function Hero({ i18n, children }: { i18n: I18n; children: ReactNode }) {
  const { copy } = i18n;
  const l = copy.landing;
  return (
    <section aria-labelledby="hero-title" className="landing-hero scheme-dark relative flex flex-col bg-coal text-ivory">
      {/* Phones: the photo backs only the headline block; lg: the whole hero (wrapper turns static). */}
      <div className="relative pt-[7.25rem] pb-8 sm:pt-[6.5rem] md:pt-[8.5rem] lg:static lg:pt-[9.5rem] lg:pb-10">
        <div className="hero-media absolute inset-y-0 right-0 w-[78%] overflow-hidden md:w-[72%] lg:w-[69%]">
          <Image src={HERO_PHOTO} alt={l.heroAlt} fill preload sizes="(min-width: 1024px) 69vw, 78vw" className="object-cover object-[50%_32%]" />
        </div>
        <div className="relative px-pad">
          <h1 id="hero-title" className="font-editorial t-hero">
            <span className="block">{l.heroTop}</span>
            <span className="block">{l.heroBottom}</span>
          </h1>
          <p className="t-lead mt-4 max-w-[20rem] sm:max-w-none lg:mt-7">{l.heroSub}</p>
          <Link href="/spaces" className="mt-5 inline-flex min-h-11 items-center gap-3 border-b border-champagne text-[15px] text-champagne transition-colors hover:text-ivory lg:mt-7 lg:text-[21px]">
            {l.explore}
            <Arrow />
          </Link>
        </div>
      </div>
      <div className="relative mt-auto px-pad pb-6 lg:pb-5">{children}</div>
    </section>
  );
}
