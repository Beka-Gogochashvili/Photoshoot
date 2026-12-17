import { Suspense } from "react";
import { Featured } from "@/components/featured";
import { Hero } from "@/components/hero";
import { LocationsGrid, readSearch, SearchForm } from "@/components/locations";
import { getI18n } from "@/lib/locale";

type SearchParams = PageProps<"/">["searchParams"];

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const i18n = await getI18n();

  return (
    <>
      <Hero i18n={i18n}>
        {/* Fallback is the same form without the URL's values, so the hero never waits. */}
        <Suspense fallback={<SearchForm basePath="/" search={readSearch({})} i18n={i18n} compact />}>
          <HeroSearch searchParams={searchParams} />
        </Suspense>
      </Hero>
      <Featured i18n={i18n} />
      <Suspense fallback={<div className="min-h-screen" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function HeroSearch({ searchParams }: { searchParams: SearchParams }) {
  const i18n = await getI18n();
  return <SearchForm basePath="/" search={readSearch(await searchParams)} i18n={i18n} compact />;
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const i18n = await getI18n();
  return <LocationsGrid basePath="/" search={readSearch(await searchParams)} i18n={i18n} />;
}
