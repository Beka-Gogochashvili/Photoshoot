import Image from "next/image";
import Link from "next/link";
import { SearchBar } from "@/components/search-bar";
import { SpaceCard } from "@/components/space-card";
import { copy, tx } from "@/lib/locale";
import { listFeaturedSpaces } from "@/modules/spaces/repository";
import { styles } from "@/modules/taxonomy/data";

const HERO_PHOTO = "https://picsum.photos/seed/framespot-hero-interior/2400/1400";

export default async function HomePage() {
  const featured = await listFeaturedSpaces(4);

  return (
    <>
      {/* Hero */}
      <section className="container-page pt-6">
        <div className="relative h-[560px] md:h-[640px]">
          <Image src={HERO_PHOTO} alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-ink/40" aria-hidden="true" />
          <div className="absolute inset-x-6 bottom-36 flex max-w-3xl flex-col gap-4 text-white md:left-14 md:bottom-32">
            <span className="text-[13px] uppercase tracking-[0.14em]">{copy.home.eyebrow}</span>
            <h1 className="font-display text-6xl leading-none md:text-[88px]">{copy.home.headline}</h1>
          </div>
          <div className="absolute inset-x-4 -bottom-28 md:inset-x-14 md:-bottom-11">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Styles */}
      <section className="container-page mt-40 md:mt-24">
        <h2 className="sr-only">{copy.home.styleHeading}</h2>
        <nav aria-label={copy.home.styleHeading} className="no-scrollbar flex gap-7 overflow-x-auto border-b border-line text-[15px]">
          <Link href="/spaces" className="shrink-0 border-b-2 border-ink pb-3.5">{copy.search.allStyles}</Link>
          {styles.map((style) => (
            <Link key={style.slug} href={`/spaces?style=${style.slug}`} className="shrink-0 pb-3.5 text-graphite hover:text-ink">
              {tx(style.label)}
            </Link>
          ))}
        </nav>
      </section>

      {/* Featured */}
      <section className="container-page mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-4xl md:text-[44px]">{copy.home.featuredHeading}</h2>
          <Link href="/spaces" className="shrink-0 text-[15px] underline underline-offset-4 hover:text-terracotta">
            {copy.home.viewAll}
          </Link>
        </div>
        <div className="mt-7 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((space, i) => (
            <SpaceCard key={space.id} space={space} priority={i < 2} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page mt-24">
        <h2 className="font-display text-4xl md:text-[44px]">{copy.home.howHeading}</h2>
        <ol className="mt-8 grid gap-10 border-t border-line pt-8 md:grid-cols-3">
          {copy.home.how.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2">
              <span className="font-display text-3xl text-terracotta">0{i + 1}</span>
              <span className="text-lg font-medium">{step.title}</span>
              <p className="text-graphite">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Host CTA */}
      <section className="container-page mt-24">
        <div className="grid items-center gap-10 bg-surface p-8 md:grid-cols-2 md:p-14">
          <div className="flex flex-col gap-5">
            <h2 className="font-display text-4xl leading-tight md:text-5xl">{copy.home.hostHeading}</h2>
            <p className="max-w-md text-lg text-ink-soft">{copy.home.hostBody}</p>
            <Link href="#" className="self-start bg-ink px-6 py-3.5 text-paper hover:bg-terracotta">
              {copy.home.hostCta}
            </Link>
          </div>
          <div className="relative aspect-[4/3] bg-bone">
            <Image src="https://picsum.photos/seed/framespot-host-space/1600/1200" alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>
    </>
  );
}
