import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ActivityFeed } from "@/components/admin/activity-feed";
import { FinanceOverview } from "@/components/admin/finance-overview";
import { AdminIcon } from "@/components/admin/icon";
import { Attention } from "@/components/admin/overview-attention";
import { RecentBookings } from "@/components/admin/overview-bookings";
import { Operations } from "@/components/admin/overview-operations";
import { OverviewPart } from "@/components/admin/overview-part";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { Heading } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { overviewCopy } from "@/i18n/admin/overview";

export const metadata: Metadata = { title: "Overview · Admin", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin">) {
  return <Suspense fallback={<AdminSkeleton />}><Overview searchParams={searchParams} /></Suspense>;
}

type Search = Pick<PageProps<"/admin">, "searchParams">;
/** Only this part follows the chosen period. */
const Finance = async ({ searchParams }: Search) => <FinanceOverview path="/admin" search={await searchParams} />;

/** `heights`: what stands in for each block of a part while it loads, about as high as the block, so the page doesn't jump. */
const Bones = ({ heights }: { heights: string[] }) => <div aria-hidden="true" className="grid gap-3">{heights.map((h, i) => <div key={i} className={`adm-bone rounded-xl! ${h}`} />)}</div>;

async function Overview({ searchParams }: Search) {
  const { locale } = await requireAdmin("/admin");
  const copy = adminCopy[locale];
  const text = overviewCopy[locale];
  const part = (content: ReactNode, ...heights: string[]) => <OverviewPart failed={text.failed} retry={copy.retry}><Suspense fallback={<Bones heights={heights} />}>{content}</Suspense></OverviewPart>;
  const all = (href: string, about: string) => ({ href, label: copy.all, about });
  return (
    <AdminPage
      title={copy.nav.overview}
      note={new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "long", timeZone: "Asia/Tbilisi" }).format(new Date())}
      actions={<Link href="/" className="adm-btn"><AdminIcon name="site" />{copy.shell.site}</Link>}
    >
      {part(<Finance searchParams={searchParams} />, "h-9!", "h-[187px]! max-[960px]:h-[260px]! max-[720px]:h-[470px]!", "h-5!")}
      <section aria-labelledby="operations" className="adm-section">
        <Heading id="operations">{text.operations}</Heading>
        {part(<Operations />, "h-[105px]! max-[1100px]:h-[220px]!")}
      </section>
      <div className="adm-two adm-section">
        <section aria-labelledby="attention">
          <Heading id="attention" link={all("/admin/moderation", copy.nav.moderation)}>{text.attention}</Heading>
          {part(<Attention />, "h-[207px]! max-[720px]:h-[400px]!", "h-[168px]!")}
        </section>
        <section aria-labelledby="activity">
          <Heading id="activity" link={all("/admin/activity", copy.nav.activity)}>{copy.nav.activity}</Heading>
          {part(<ActivityFeed limit={6} />, "h-[340px]!")}
        </section>
      </div>
      <section aria-labelledby="bookings" className="adm-section">
        <Heading id="bookings" link={all("/admin/bookings", copy.nav.bookings)}>{text.recentBookings}</Heading>
        {part(<RecentBookings />, "h-[260px]! max-[1000px]:h-[900px]!")}
      </section>
    </AdminPage>
  );
}
