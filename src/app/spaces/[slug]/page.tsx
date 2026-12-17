import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingPanel } from "@/components/booking-panel";
import { fmt } from "@/i18n/format";
import { getI18n } from "@/lib/locale";
import { getSpaceBySlug, listSpaceSlugs } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

export async function generateStaticParams() {
  return (await listSpaceSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/spaces/[slug]">): Promise<Metadata> {
  const space = await getSpaceBySlug((await params).slug);
  return space ? { title: space.title.en, description: space.summary.en } : {};
}

export default function ListingPage({ params }: PageProps<"/spaces/[slug]">) {
  return (
    <Suspense fallback={<div className="container-page h-[60vh] pt-8" />}>
      <Listing params={params} />
    </Suspense>
  );
}

async function Listing({ params }: { params: Promise<{ slug: string }> }) {
  const { copy, tx } = await getI18n();
  const space = await getSpaceBySlug((await params).slug);
  if (!space) notFound();

  const [cover, ...rest] = space.photos;
  const thumbs = rest.slice(0, 4);
  const style = term(space.styles[0]);
  const district = term(space.district);
  const type = term(space.type);

  const specs = [
    { label: copy.listing.area, value: `${space.areaSqm} m²` },
    { label: copy.listing.ceiling, value: space.ceilingM > 0 ? `${space.ceilingM} m` : "Open air" },
    { label: copy.listing.light, value: tx(space.light) },
    { label: copy.listing.capacity, value: fmt(copy.listing.people, { count: space.capacity }) },
  ];

  return (
    <div className="container-page pt-8">
      <Link href="/spaces" className="text-[15px] text-graphite hover:text-ink">← {copy.listing.backToSearch}</Link>

      {/* Gallery */}
      <div className="relative mt-5 grid h-[360px] grid-cols-1 gap-2 md:h-[528px] md:grid-cols-[2fr_1fr_1fr] md:grid-rows-2">
        <div className="relative bg-bone md:row-span-2">
          <Image src={cover.url} alt={tx(cover.alt)} fill preload sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        {thumbs.map((photo, i) => (
          <div key={photo.url} className="relative hidden bg-bone md:block">
            <Image src={photo.url} alt={tx(photo.alt)} fill preload={i < 2} sizes="25vw" className="object-cover" />
          </div>
        ))}
        <button type="button" className="absolute bottom-4 right-4 bg-paper px-4 py-2 text-[14px] hover:bg-surface">
          {fmt(copy.listing.photos, { count: space.photos.length })}
        </button>
      </div>

      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-20">
        <div className="flex flex-col gap-10">
          <header className="flex flex-col gap-2">
            <span className="label">
              {[style, district, type].filter(Boolean).map((t) => tx(t!.label)).join(" · ")}
            </span>
            <h1 className="font-display text-5xl leading-[1.05] md:text-[56px]">{tx(space.title)}</h1>
            <span className="text-[15px] text-graphite">
              {fmt(copy.listing.hostedBy, { name: space.hostName })} · {copy.listing.new}
            </span>
          </header>

          <dl className="grid grid-cols-2 border-y border-line md:grid-cols-4">
            {specs.map((spec) => (
              <div key={spec.label} className="flex flex-col gap-0.5 py-4">
                <dt className="label">{spec.label}</dt>
                <dd className="text-lg">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-3xl">{copy.listing.about}</h2>
            <p className="max-w-2xl text-lg leading-relaxed text-ink-soft">{tx(space.description)}</p>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="font-display text-3xl">{copy.listing.forTheShoot}</h2>
            <ul className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2 md:grid-cols-3">
              {space.amenities.map((slug) => (
                <li key={slug} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="size-1.5 bg-terracotta" />
                  {term(slug) ? tx(term(slug)!.label) : slug}
                </li>
              ))}
            </ul>
          </section>

          {space.packages.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="font-display text-3xl">{copy.listing.packages}</h2>
              <ul className="divide-y divide-line border-y border-line">
                {space.packages.map((p) => (
                  <li key={p.id} className="flex items-baseline justify-between gap-4 py-4">
                    <span className="flex flex-col">
                      <span className="text-lg">{tx(p.name)}</span>
                      <span className="text-[14px] text-graphite">
                        {fmt(copy.listing.hours, { count: p.hours })} · {fmt(copy.listing.people, { count: p.maxPeople })}
                      </span>
                    </span>
                    <span className="font-display text-2xl">{p.price} ₾</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="font-display text-3xl">{copy.listing.houseRules}</h2>
            <ul className="flex flex-col gap-1.5 text-ink-soft">
              {space.houseRules.map((rule) => <li key={rule.en}>{tx(rule)}</li>)}
            </ul>
          </section>

          <section className="grid gap-8 border-t border-line pt-8 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-3xl">{copy.listing.location}</h2>
              <p>{district && tx(district.label)}, Tbilisi</p>
              <p className="text-[14px] text-graphite">{copy.listing.locationNote}</p>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-3xl">{copy.listing.cancellation}</h2>
              <p className="text-ink-soft">{copy.policies[space.cancellationPolicy]}</p>
            </div>
          </section>
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <BookingPanel
            hourlyRate={space.hourlyRate}
            minHours={space.minHours}
            bookingMode={space.bookingMode}
            policy={copy.policies[space.cancellationPolicy]}
            packages={space.packages.map((p) => ({ id: p.id, name: tx(p.name), hours: p.hours, price: p.price }))}
            copy={copy.booking}
          />
        </div>
      </div>
    </div>
  );
}
