import type { Metadata } from "next";
import { io } from "next/cache";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readSearch } from "@/components/locations";
import { OpenAtTop } from "@/components/open-at-top";
import { Reveals } from "@/components/reveals";
import { RouteScope } from "@/components/route-scope";
import { SpaceBooking } from "@/components/space-booking";
import { SpacePhotos } from "@/components/space-photos";
import { SpaceShowcase } from "@/components/space-showcase";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { tbilisiNow } from "@/lib/tbilisi-now";
import { DEMO_BOOKING } from "@/modules/demo/booking";
import { getSpaceBySlug, listSpaceSlugs } from "@/modules/spaces/repository";
import type { Space } from "@/modules/spaces/types";
import { term } from "@/modules/taxonomy/data";

export async function generateStaticParams() {
  const slugs = await listSpaceSlugs();
  // Cache Components needs at least one param at build time; "_" renders the 404. Other slugs render on first visit.
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/spaces/[slug]">): Promise<Metadata> {
  const space = await getSpaceBySlug((await params).slug);
  return space ? { title: space.demo ? `${space.title.en} (demo)` : space.title.en, description: space.summary.en } : {};
}

export default function ListingPage({ params, searchParams }: PageProps<"/spaces/[slug]">) {
  return (
    <Suspense fallback={<div className="sd min-h-screen" />}>
      <Resolve params={params} searchParams={searchParams} />
    </Suspense>
  );
}

// The 404 status for unknown slugs comes from src/proxy.ts: here, after the shell has streamed, notFound() shows the page only.
async function Resolve({ params, searchParams }: PageProps<"/spaces/[slug]">) {
  const space = await getSpaceBySlug((await params).slug);
  if (!space) notFound();
  return <Listing space={space} searchParams={searchParams} />;
}

/** Default gallery preview: up to four photos after the opening one; with four or fewer photos, show them all. Never padded. */
const galleryOf = (count: number) => (count > 4 ? [1, 2, 3, 4] : Array.from({ length: count }, (_, i) => i)).slice(0, 4);

async function Listing({ space, searchParams }: { space: Space; searchParams: PageProps<"/spaces/[slug]">["searchParams"] }) {
  const { locale, copy, tx } = await getI18n();
  // Demo listings have no price or capacity: their booking preview uses the labelled demonstration values instead.
  const demo = space.demo;
  const { hourlyRate = 0, minHours = 1, capacity: capacityCount = 0 } = demo ? DEMO_BOOKING : space;
  const search = readSearch(await searchParams);
  await io(); // fresh clock per request
  const { today, hour } = tbilisiNow();
  const d = copy.detail;

  const photos = (space.detailPhotos ?? space.photos).map((p) => ({ url: p.url, alt: tx(p.alt), caption: p.caption ? tx(p.caption) : undefined, focus: p.focus }));
  const gallery = space.gallery?.filter((i) => i < photos.length) ?? galleryOf(photos.length);
  // Behind the booking section: a photo the gallery above doesn't already show, when there is one.
  const backdrop = space.bookingPhoto ?? space.photos.find((_, i) => i > 0 && !gallery.includes(i)) ?? space.photos[0];
  const title = tx(space.title);
  const district = term(space.district);
  const m = copy.demo;
  const perHour = `${hourlyRate} ${d.perHour}`;
  const l = copy.listing;
  const ka = locale === "ka";
  const place = demo ? demo.place : [district && tx(district.label), copy.discover.anyLocation].filter(Boolean).join(", ");
  const summary = tx(space.summary);
  const description = tx(space.description ?? space.summary);
  const names = (slugs: string[] = []) => slugs.map(term).filter((t) => t !== undefined).map((t) => tx(t.label)).join(", ");
  // Only what the listing really holds; a missing value drops its row.
  const facts = [
    [copy.discover.type, names([space.type])],
    [copy.discover.style, names(space.styles)],
    [l.area, space.areaSqm && `${space.areaSqm} ${ka ? "მ²" : "m²"}`],
    [l.ceiling, space.ceilingM && `${space.ceilingM} ${ka ? "მ" : "m"}`],
    [l.light, space.light && tx(space.light)],
    [l.forTheShoot, names(space.amenities)],
  ].filter(([, value]) => value);
  const hours = minHours === 1 ? d.hourOne : fmt(d.hourMany, { count: minHours });

  const about = (
    <section aria-labelledby="sd-about-title" className="sd-about" data-reveal="">
      <div>
        <h2 id="sd-about-title" className="sd-h2 sd-h2-text">{l.about}</h2>
        <p className="sd-desc">{summary}</p>
        {description !== summary && <p className="sd-desc">{description}</p>}
        {space.illustrativePhotos && <p className="sd-note">{d.illustrative}</p>}
      </div>
      <dl className="sd-facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  );

  return (
    <div className="sd">
      <RouteScope name="detail" />
      <OpenAtTop />
      <Reveals />
      <header className="sd-head">
        <h1 className="sd-title">{title}</h1>
        <p className="sd-meta">{[place, demo ? m.short : space.hourlyRate && perHour].filter(Boolean).join(" · ")}</p>
      </header>

      {photos.length > 0 ? (
        <SpaceShowcase
          name={title}
          place={place}
          photos={photos}
          gallery={gallery}
          copy={d}
        >
          {about}
        </SpaceShowcase>
      ) : about}

      <Suspense fallback={null}><SpacePhotos slug={space.slug} title={title} /></Suspense>

      <section aria-labelledby="sd-plan-title" className="sd-book scheme-dark" data-curated={space.bookingPhoto ? "" : undefined}>
        {backdrop && <Image src={backdrop.url} alt="" fill sizes="100vw" className="sd-book-photo object-cover" />}
        <div aria-hidden="true" className="sd-book-shade" />
        <div className="sd-book-inner">
          <div className="sd-book-info">
            <h2 id="sd-plan-title" className="sd-h2">{d.plan}</h2>
            <dl className="sd-facts">
              <div><dt>{demo ? m.rate : d.rate}</dt><dd>{perHour}</dd></div>
              <div><dt>{d.minBooking}</dt><dd>{hours}</dd></div>
              <div><dt>{d.guests}</dt><dd>{fmt(l.people, { count: capacityCount })}</dd></div>
            </dl>
            {demo && <p className="sd-book-note">{m.bookingPreview}</p>}
          </div>
          <SpaceBooking
            today={today}
            nowHour={hour}
            initialDate={search.date}
            initialStart={search.start}
            initialEnd={search.end}
            initialGuests={search.guests}
            hourlyRate={hourlyRate}
            minHours={minHours}
            capacity={capacityCount}
            currency={locale === "ka" ? "₾" : "GEL"}
            days={copy.landing.days}
            months={copy.landing.months}
            copy={d}
            calendar={{ ...copy.calendar, months: copy.landing.months, days: copy.landing.days, weekdays: d.weekdays }}
          />
        </div>
      </section>

      {demo && (
        <details className="sd-credits">
          <summary className="sd-credits-summary">{m.credits}</summary>
          <p className="sd-note">{m.creditsNote}</p>
          <ol className="sd-credits-list">
            {space.photos.map((p, i) => p.credit && (
              <li key={p.url}>
                <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span> {p.credit.title} · {p.credit.author} ·{" "}
                {p.credit.licenseUrl ? <a href={p.credit.licenseUrl} rel="license noopener" target="_blank">{p.credit.license}</a> : p.credit.license} ·{" "}
                <a href={p.credit.sourcePage} rel="noopener" target="_blank">{m.source}</a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
