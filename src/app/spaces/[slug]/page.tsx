import type { Metadata } from "next";
import { io } from "next/cache";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readSearch } from "@/components/locations";
import { OpenAtTop } from "@/components/open-at-top";
import { RouteScope } from "@/components/route-scope";
import { SpaceBooking } from "@/components/space-booking";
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
  const backdrop = space.bookingPhoto ?? space.photos[space.photos.length > 1 ? 1 : 0];
  const title = tx(space.title);
  const district = term(space.district);
  const m = copy.demo;
  const perHour = `${hourlyRate} ${d.perHour}`;
  const capacity = fmt(d.upTo, { count: capacityCount });
  const hours = minHours === 1 ? d.hourOne : fmt(d.hourMany, { count: minHours });

  return (
    <div className="sd">
      <RouteScope name="detail" />
      <OpenAtTop />
      <h1 className="sd-title">{title}</h1>

      {photos.length > 0 && (
        <SpaceShowcase
          name={title}
          place={demo ? demo.place : [district && tx(district.label), copy.discover.anyLocation].filter(Boolean).join(", ")}
          photos={photos}
          gallery={gallery}
          // Demo listings: the city and a short demo tag under the photo, so demonstration prices never pass for real ones.
          price={demo ? demo.place.split(",")[0] : perHour}
          capacity={demo ? m.short : capacity}
          summary={tx(space.summary)}
          note={space.illustrativePhotos ? d.illustrative : undefined}
          copy={d}
        />
      )}

      <section aria-labelledby="sd-plan-title" className="sd-book scheme-dark" data-curated={space.bookingPhoto ? "" : undefined}>
        {backdrop && <Image src={backdrop.url} alt="" fill sizes="100vw" className="sd-book-photo object-cover" />}
        <div aria-hidden="true" className="sd-book-shade" />
        <div className="sd-book-inner">
          <div className="sd-book-info">
            <h2 id="sd-plan-title" className="sd-h2">{d.plan}</h2>
            <dl className="sd-facts">
              <div><dt className="sd-label">{demo ? m.rate : d.rate}</dt><dd className="sd-fact">{perHour}</dd></div>
              <div><dt className="sd-label">{d.minBooking}</dt><dd className="sd-fact">{hours}</dd></div>
              <div><dt className="sr-only">{d.guests}</dt><dd className="sd-fact">{capacity}</dd></div>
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
