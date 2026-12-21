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
import { getSpaceBySlug, listSpaceSlugs } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

export async function generateStaticParams() {
  const slugs = await listSpaceSlugs();
  // Cache Components needs at least one param at build time; "_" renders the 404. Other slugs render on first visit.
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/spaces/[slug]">): Promise<Metadata> {
  const space = await getSpaceBySlug((await params).slug);
  return space ? { title: space.title.en, description: space.summary.en } : {};
}

export default function ListingPage({ params, searchParams }: PageProps<"/spaces/[slug]">) {
  return (
    <Suspense fallback={<div className="sd min-h-screen" />}>
      <Listing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

/** Tbilisi's calendar date and hour, so past days and slots are disabled correctly whatever the server zone. */
function tbilisiNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tbilisi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

async function Listing({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: PageProps<"/spaces/[slug]">["searchParams"] }) {
  const { locale, copy, tx } = await getI18n();
  const space = await getSpaceBySlug((await params).slug);
  if (!space) notFound();
  const search = readSearch(await searchParams);
  await io(); // fresh clock per request
  const { today, hour } = tbilisiNow();
  const d = copy.detail;

  const photos = (space.detailPhotos ?? space.photos).map((p) => ({ url: p.url, alt: tx(p.alt), caption: p.caption ? tx(p.caption) : undefined }));
  // Gallery: up to four photos after the opening one; with four or fewer photos, show them all. Never padded.
  const gallery = (photos.length > 4 ? [1, 2, 3, 4] : photos.map((_, i) => i)).slice(0, 4);
  const backdrop = space.bookingPhoto ?? space.photos[space.photos.length > 1 ? 1 : 0];
  const title = tx(space.title);
  const district = term(space.district);
  const perHour = `${space.hourlyRate} ${d.perHour}`;
  const capacity = fmt(d.upTo, { count: space.capacity });
  const hours = space.minHours === 1 ? d.hourOne : fmt(d.hourMany, { count: space.minHours });

  return (
    <div className="sd">
      <RouteScope name="detail" />
      <OpenAtTop />
      <h1 className="sd-title">{title}</h1>

      {photos.length > 0 && (
        <SpaceShowcase
          name={title}
          place={[district && tx(district.label), copy.discover.anyLocation].filter(Boolean).join(", ")}
          photos={photos}
          gallery={gallery}
          price={perHour}
          capacity={capacity}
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
              <div><dt className="sd-label">{d.rate}</dt><dd className="sd-fact">{perHour}</dd></div>
              <div><dt className="sd-label">{d.minBooking}</dt><dd className="sd-fact">{hours}</dd></div>
              <div><dt className="sr-only">{d.guests}</dt><dd className="sd-fact">{capacity}</dd></div>
            </dl>
          </div>
          <SpaceBooking
            today={today}
            nowHour={hour}
            initialDate={search.date}
            initialStart={search.start}
            initialEnd={search.end}
            initialGuests={search.guests}
            hourlyRate={space.hourlyRate}
            minHours={space.minHours}
            capacity={space.capacity}
            currency={locale === "ka" ? "₾" : "GEL"}
            days={copy.landing.days}
            months={copy.landing.months}
            copy={d}
            calendar={{ ...copy.calendar, months: copy.landing.months, days: copy.landing.days, weekdays: d.weekdays }}
          />
        </div>
      </section>
    </div>
  );
}
