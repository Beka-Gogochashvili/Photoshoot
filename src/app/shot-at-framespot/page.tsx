import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { setLocale } from "@/app/actions";
import { RouteScope } from "@/components/route-scope";
import { ThemeToggle } from "@/components/theme-toggle";
import { OpenAtTop } from "@/components/open-at-top";
import { BackLink, ShotWall } from "@/components/shots/shot-wall";
import { getI18n } from "@/lib/locale";
import { SHOT_CATEGORIES, listShots } from "@/modules/photos/shots";

export const metadata: Metadata = {
  title: "Behind the Frame",
  description: "Photographs for the next shoot, each with a space to match.",
};

export default function ShotsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Gallery />
    </Suspense>
  );
}

async function Gallery() {
  const i18n = await getI18n();
  const { shots, demo } = (await listShots(i18n)).gallery;
  const copy = i18n.copy.shots;
  const other = i18n.locale === "ka" ? "en" : "ka";
  const [shot, at] = copy.lead.split(" ");
  return (
    <div className="sg">
      <OpenAtTop />
      <RouteScope name="shots" />
      <div className="sg-bar">
        <BackLink label={copy.back} />
        <ThemeToggle label={i18n.copy.nav.theme} />
        <form action={setLocale} aria-label={i18n.copy.nav.language}>
          <button type="submit" name="locale" value={other} lang={other}>{other.toUpperCase()}</button>
        </form>
      </div>
      <h1 lang="en" className="sg-title">{shot} <i>{at}</i> FrameSpot</h1>
      <p className="sg-label">{copy.label}{demo && ` · ${copy.demo}`}</p>
      {shots.length ? <ShotWall shots={shots} kinds={SHOT_CATEGORIES.filter((kind) => shots.some((s) => s.category === kind))} copy={copy} /> : (
        <div className="sg-empty">
          <p>{copy.empty}</p>
          <Link href="/spaces" className="pill"><span>{copy.browse}</span></Link>
        </div>
      )}
    </div>
  );
}
