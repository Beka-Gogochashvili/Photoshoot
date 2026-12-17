import { Suspense } from "react";
import { Hero, HeroSearch } from "@/components/hero";
import { Atmosphere, Discover, HostCta, HowItWorks, PlanSection } from "@/components/landing";
import { readSearch } from "@/components/locations";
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
      <Atmosphere i18n={i18n} />
      <Discover i18n={i18n} />
      <Suspense fallback={<div className="min-h-[54rem] bg-coal" />}>
        <PlanSection />
      </Suspense>
      <HowItWorks i18n={i18n} />
      <HostCta i18n={i18n} />
    </>
  );
}

async function SearchFromUrl({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const i18n = await getI18n();
  return <HeroSearch search={readSearch(await searchParams)} i18n={i18n} />;
}
