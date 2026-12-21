import Image from "next/image";
import { io } from "next/cache";
import Link from "next/link";
import { BookingPlanner } from "@/components/booking-planner";
import { FavoriteButton } from "@/components/favorite-button";
import { fmt } from "@/i18n/format";
import { getI18n, type I18n } from "@/lib/locale";
import { listFeaturedSpaces } from "@/modules/spaces/repository";
import { term } from "@/modules/taxonomy/data";

const ATMOSPHERES = [
  { key: "oldTbilisi", href: "/spaces?style=old-tbilisi", photo: "/images/site/balcony.webp", position: "object-[30%_50%]" },
  { key: "daylight", href: "/spaces?type=studio", photo: "/images/spaces/daylight-cyclorama-studio-vera/4.webp", position: "object-center" },
  { key: "modernist", href: "/spaces?style=soviet-modernist", photo: "/images/spaces/concrete-atrium-saburtalo/1.webp", position: "object-center" },
  { key: "botanical", href: "/spaces?style=botanical", photo: "/images/spaces/glasshouse-garden-mtatsminda/3.webp", position: "object-[50%_55%]" },
] as const;

export function Atmosphere({ i18n }: { i18n: I18n }) {
  const l = i18n.copy.landing;
  return (
    <section aria-labelledby="atmosphere-title" className="bg-band px-pad pt-8 pb-6 text-coal md:pt-11 lg:pb-6">
      <div className="flex items-center gap-6 lg:gap-8">
        <h2 id="atmosphere-title" className="font-editorial t-md shrink-0">{l.atmosphere}</h2>
        <span aria-hidden="true" className="h-px flex-1 bg-coal/40" />
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 md:mt-7 lg:grid-cols-4 lg:gap-3.5">
        {ATMOSPHERES.map((a) => (
          <li key={a.key}>
            <Link href={a.href} className="group tile-shade relative block aspect-[16/10] overflow-hidden bg-coal/10 outline-offset-4 focus-visible:outline-coal lg:aspect-[347/254]">
              <Image src={a.photo} alt="" fill sizes="(min-width: 1024px) 23vw, 46vw" className={`lift object-cover ${a.position}`} />
              <span className="absolute bottom-2.5 left-3 z-10 font-editorial text-[19px] leading-tight text-white md:bottom-4 md:left-5 md:text-[26px] lg:text-[32px]">
                {l.atmospheres[a.key]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function Discover({ i18n }: { i18n: I18n }) {
  const { copy, tx } = i18n;
  const l = copy.landing;
  const spaces = await listFeaturedSpaces(3);
  if (!spaces.length) return null;
  return (
    <section aria-labelledby="discover-title" className="bg-bg-alt pt-7 pb-8 text-fg md:pt-9 lg:pb-12">
      <div className="px-pad">
        <h2 id="discover-title" className="font-editorial t-lg">{l.discover}</h2>
        <p className="t-lead mt-1.5 lg:mt-2">{l.discoverSub}</p>
        <p className="mt-1 text-xs text-fg-muted">{copy.home.illustrative}</p>
      </div>
      <ul className="discover-rail mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-[var(--pad)] px-pad md:grid md:grid-cols-3 md:gap-8 md:overflow-visible lg:mt-7">
        {spaces.map((space) => {
          const district = term(space.district);
          const title = tx(space.title);
          return (
            /* Whole card is one link (stretched from the title); the heart sits above it. Price is pinned to the bottom so it lines up across cards. */
            <li key={space.id} className="group relative flex w-[44vw] shrink-0 snap-start flex-col outline-offset-4 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-accent md:w-auto">
              <div className="relative aspect-[4/5] overflow-hidden bg-line md:aspect-square">
                <Image src={space.photos[0].url} alt={tx(space.photos[0].alt)} fill sizes="(min-width: 768px) 31vw, 44vw" className="lift object-cover" />
              </div>
              <div className="mt-3 flex flex-1 flex-col lg:mt-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-editorial t-card min-w-0">
                    <Link href={`/spaces/${space.slug}`} className="transition-colors after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">{title}</Link>
                  </h3>
                  <span className="relative z-10 -mt-1.5">
                    <FavoriteButton slug={space.slug} label={fmt(l.save, { name: title })} />
                  </span>
                </div>
                {district && <p className="mt-1 text-[13px] text-fg-muted md:text-[15px] lg:text-[16px]">{tx(district.label)}, {l.search.anyLocation}</p>}
                <p className="mt-auto pt-2 font-editorial text-[20px] leading-none tabular-nums lg:pt-4 lg:text-[30px]">
                  {space.hourlyRate} <span className="text-[0.8em]">{l.perHour}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Tbilisi's calendar date and hour, so past days and slots are disabled correctly whatever the server zone. */
function tbilisiNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tbilisi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export async function PlanSection() {
  const { copy, tx } = await getI18n();
  const l = copy.landing;
  const [space] = await listFeaturedSpaces(1);
  if (!space) return null;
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
    <section aria-labelledby="how-title" className="bg-bg px-pad pt-7 pb-6 text-fg lg:grid lg:grid-cols-[minmax(0,24rem)_1fr] lg:items-center lg:gap-10 lg:py-12">
      <h2 id="how-title" className="font-editorial t-lg">{l.how}</h2>
      <ol className="mt-4 lg:mt-0 lg:grid lg:grid-cols-3">
        {l.steps.map((step, i) => (
          <li key={step.title} className="flex items-center gap-5 border-b border-line py-4 last:border-b-0 lg:block lg:border-b-0 lg:border-l lg:px-11 lg:py-1 lg:first:border-l-0 lg:first:pl-0">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-11 shrink-0 px-1.5 text-accent lg:size-9 lg:px-0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
              {STEP_ICONS[i]}
            </svg>
            <span aria-hidden="true" className="h-11 w-px bg-line lg:hidden" />
            <div className="lg:mt-3">
              <h3 className="font-editorial text-[20px] leading-snug lg:text-[29px]">{step.title}</h3>
              <p className="mt-0.5 text-[13px] leading-snug text-fg-muted lg:mt-1 lg:max-w-[17rem] lg:text-[17px]">{step.body}</p>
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
      <div className="relative flex min-h-[18rem] flex-col items-start justify-center px-pad py-10 md:min-h-[29rem] lg:pl-[5.5rem]">
        <h2 id="host-title" className="font-editorial t-lg max-w-[7ch] md:max-w-[13ch]">{l.hostTitle}</h2>
        <p className="mt-3 max-w-[15rem] text-[14px] leading-snug md:mt-5 md:max-w-[25rem] md:text-[19px]">{l.hostBody}</p>
        <Link href="/hosts" className="mt-4 inline-flex min-h-12 items-center bg-action px-11 text-[16px] font-medium text-on-action transition-colors hover:bg-action-deep md:mt-7 md:min-h-[52px] md:px-[4.25rem] md:text-[19px]">
          {l.hostCta}
        </Link>
      </div>
    </section>
  );
}
