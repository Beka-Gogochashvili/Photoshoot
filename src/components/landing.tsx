import Image from "next/image";
import { io } from "next/cache";
import Link from "next/link";
import { BookingPlanner } from "@/components/booking-planner";
import { Go, SpaceCard } from "@/components/space-card";
import { fmt } from "@/i18n/format";
import { getI18n, type I18n } from "@/lib/locale";
import { tbilisiNow } from "@/lib/tbilisi-now";
import { listFeaturedSpaces, listSpaces } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

/** Style filters over the listings, each with a photo of a listing that filter returns. No photo repeats one of the Collections cards (hero.tsx). */
const ATMOSPHERES = [
  { key: "luxury", href: "/spaces?style=luxury", photo: "/images/demo/royal-pavilion/01.webp" },
  { key: "vintage", href: "/spaces?style=vintage", photo: "/images/demo/casa-loma/01.webp" },
  { key: "botanical", href: "/spaces?style=botanical", photo: "/images/demo/kew-palm/06.webp" },
  { key: "industrial", href: "/spaces?style=industrial", photo: "/images/demo/battersea/03.webp" },
] as const;

export function Atmosphere({ i18n }: { i18n: I18n }) {
  const l = i18n.copy.landing;
  return (
    <section aria-labelledby="atmosphere-title" className="hs">
      <div className="hs-head">
        <h2 id="atmosphere-title" className="t-section">{l.atmosphere}</h2>
      </div>
      <ul className="hs-tiles">
        {ATMOSPHERES.map((a) => (
          <li key={a.key}>
            <Link href={a.href} className="hs-tile">
              <span className="hs-tile-photo">
                <Image src={a.photo} alt="" fill sizes="(min-width: 1024px) 23vw, 46vw" className="hs-tile-img" />
              </span>
              <h3 className="hs-tile-title t-item">{l.atmospheres[a.key]}</h3>
              <Go />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function Discover({ i18n }: { i18n: I18n }) {
  const { copy } = i18n;
  const l = copy.landing;
  const [spaces, all] = await Promise.all([listFeaturedSpaces(3), listSpaces()]);
  const demo = spaces.some((s) => s.demo);
  if (!spaces.length) return null;
  return (
    <section aria-labelledby="discover-title" className="hs">
      <div className="hs-head">
        <h2 id="discover-title" className="t-section">{l.discover}</h2>
        {all.length > spaces.length && (
          <Link href="/spaces" className="hs-more">{fmt(l.exploreAll, { count: all.length })}<Go /></Link>
        )}
        {/* "…in Tbilisi" would mislabel the foreign demo listings, so it shows only with real listings. */}
        <p className="hs-note">{demo ? copy.demo.notice : `${l.discoverSub} ${copy.home.illustrative}`}</p>
      </div>
      <ul className="ds-grid hs-cards">
        {spaces.map((space) => (
          <li key={space.id} className="ds-card">
            <SpaceCard space={space} i18n={i18n} heading="h3" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function PlanSection() {
  const { copy, tx } = await getI18n();
  const l = copy.landing;
  const [space] = await listFeaturedSpaces(1);
  // Needs a price and capacity: demo listings have neither, so the planner hides in demo mode.
  if (!space?.hourlyRate || !space.minHours || !space.capacity) return null;
  await io(); // fresh clock per request, outside the static shell
  const { today, hour } = tbilisiNow();
  const style = term(space.styles[0]);
  const thumb = space.photos[0];

  return (
    <section aria-labelledby="plan-title" className="scheme-dark relative overflow-hidden bg-coal text-ivory">
      <Image src="/images/site/staircase-lanterns.webp" alt="" fill sizes="100vw" className="plan-photo object-cover object-[60%_50%]" />
      <div aria-hidden="true" className="plan-shade absolute inset-0" />
      <div className="relative mx-auto grid max-w-[80rem] gap-8 px-pad pt-12 pb-10 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-[4.5rem] lg:pt-[5.5rem] lg:pb-16 xl:pl-[7rem]">
        <div>
          <h2 id="plan-title" className="font-editorial t-xl text-champagne">{l.plan}</h2>
          <span aria-hidden="true" className="mt-5 block h-px w-7 bg-ivory lg:mt-7" />
          <p className="mt-5 max-w-[26rem] text-[15px] leading-relaxed lg:hidden">{tx(space.summary)}</p>
          <div className="mt-6 hidden lg:block">
            <p className="font-editorial text-[30px] leading-tight">{tx(space.title)}</p>
            {style && <p className="font-editorial text-[30px] italic leading-tight text-champagne">{tx(style.label)}</p>}
            <Link href={`/spaces/${space.slug}`} className="mt-4 inline-flex min-h-11 items-center font-editorial text-[19px] underline decoration-1 underline-offset-6 transition-colors hover:text-champagne">
              {l.viewSpace}
            </Link>
            <div className="relative mt-4 aspect-[222/208] w-[19rem] overflow-hidden">
              <Image src={thumb.url} alt={tx(thumb.alt)} fill sizes="304px" className="object-cover" />
            </div>
          </div>
        </div>
        <BookingPlanner
          today={today}
          nowHour={hour}
          hourlyRate={space.hourlyRate}
          minHours={space.minHours}
          capacity={space.capacity}
          copy={{ ...l, guestOne: l.search.guestOne, guestMany: l.search.guestMany, notLive: copy.booking.notLive }}
          calendar={{ ...copy.calendar, months: l.months, days: l.days, weekdays: copy.detail.weekdays }}
        />
      </div>
    </section>
  );
}

const STEP_ICONS = [
  <path key="s" d="M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM15.5 15.5l5.5 5.5" />,
  <path key="c" d="M3.5 5h17v15.5h-17zM3.5 9.5h17M8 3v4M16 3v4" />,
  <path key="p" d="M21 3 3 10.5l7.5 3L21 3Zm0 0-10.5 10.5L13.5 21 21 3Z" />,
];

export function HowItWorks({ i18n }: { i18n: I18n }) {
  const l = i18n.copy.landing;
  return (
    <section aria-labelledby="how-title" className="hs">
      <h2 id="how-title" className="t-section">{l.how}</h2>
      <ol className="hs-steps">
        {l.steps.map((step, i) => (
          <li key={step.title} className="hs-step">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="hs-step-icon" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
              {STEP_ICONS[i]}
            </svg>
            <div>
              <h3 className="t-item">{step.title}</h3>
              <p className="t-body mt-1.5 text-fg-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HostCta({ i18n }: { i18n: I18n }) {
  const l = i18n.copy.landing;
  return (
    <section aria-labelledby="host-title" className="scheme-dark relative overflow-hidden bg-coal text-ivory">
      <Image src="/images/site/courtyard.webp" alt="" fill sizes="100vw" className="object-cover object-[65%_50%]" />
      <div aria-hidden="true" className="host-shade absolute inset-0" />
      <div className="hs-host">
        <h2 id="host-title" className="t-section">{l.hostTitle}</h2>
        <p className="t-body mt-3 max-w-[30ch] md:mt-4 md:max-w-[38ch]">{l.hostBody}</p>
        <Link href="/hosts" className="btn mt-(--space-4) md:mt-(--space-5)">
          {l.hostCta}
        </Link>
      </div>
    </section>
  );
}
