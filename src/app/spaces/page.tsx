import type { Metadata } from "next";
import { Suspense } from "react";
import { Discovery } from "@/components/discovery";
import { getI18n } from "@/lib/locale";

export const metadata: Metadata = { title: "Discover spaces" };

export default function SearchPage({ searchParams }: PageProps<"/spaces">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/spaces">["searchParams"] }) {
  const i18n = await getI18n();
  return <Discovery params={await searchParams} i18n={i18n} />;
}
