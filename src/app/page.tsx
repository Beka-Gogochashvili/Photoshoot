import { Suspense } from "react";
import { Atmosphere } from "@/components/atmosphere";
import { Collections } from "@/components/collections";
import { ExploreSpaces } from "@/components/explore-spaces";
import { Hero } from "@/components/hero";
import { HeroSearch } from "@/components/cinema/hero-search";
import { HostCta, HowItWorks, PlanSection } from "@/components/landing";
import { readSearch } from "@/components/locations";
import { Reveals } from "@/components/reveals";
import { ShotSection } from "@/components/shots/shot-section";
import { getI18n } from "@/lib/locale";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const i18n = await getI18n();

  return (
    <>
      <Hero i18n={i18n}>
        {/* Fallback is the same form without the URL's values, so the hero never waits. */}
        <Suspense fallback={<HeroSearch search={readSearch({})} i18n={i18n} />}>
          <SearchFromUrl searchParams={searchParams} />
        </Suspense>
      </Hero>
      <Collections i18n={i18n} />
      <Atmosphere i18n={i18n} />
      <ExploreSpaces i18n={i18n} />
      <ShotSection i18n={i18n} />
      <Suspense fallback={<div className="min-h-[54rem] bg-coal" />}>
        <PlanSection />
      </Suspense>
      <HowItWorks i18n={i18n} />
      <HostCta i18n={i18n} />
      <Reveals />
    </>
  );
}

async function SearchFromUrl({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const i18n = await getI18n();
  return <HeroSearch search={readSearch(await searchParams)} i18n={i18n} />;
}
