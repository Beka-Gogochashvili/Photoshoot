import type { Metadata } from "next";
import { Suspense } from "react";
import { LocationsGrid, readSearch, SearchPanel } from "@/components/locations";
import { getI18n } from "@/lib/locale";

export const metadata: Metadata = { title: "All locations" };

export default function SearchPage({ searchParams }: PageProps<"/spaces">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/spaces">["searchParams"] }) {
  const i18n = await getI18n();
  const search = readSearch(await searchParams);
  return (
    <>
      <SearchPanel basePath="/spaces" search={search} i18n={i18n} />
      <LocationsGrid basePath="/spaces" search={search} i18n={i18n} />
    </>
  );
}
