import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatDate, formatDayMonth } from "@/app/admin/format";
import { Toolbar } from "@/components/admin/controls";
import { PhotoDecision } from "@/components/admin/moderation-decision";
import { PhotoImage, PhotoZoom } from "@/components/admin/moderation-image";
import { PhotoSteps } from "@/components/admin/moderation-steps";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { Empty, Note, Pager, RecordLink, Status, Tabs, withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { moderationCopy } from "@/i18n/admin/moderation";
import { overviewCopy } from "@/i18n/admin/overview";
import { fmt } from "@/i18n/format";
import { photoStatus, reviewQueue } from "@/modules/photos/review";

export const metadata: Metadata = { title: "Moderation · Admin", robots: { index: false } };

const TABS = ["all", "pending", "approved", "rejected"] as const;
const PATH = "/admin/moderation";

export default function Page(props: PageProps<"/admin/moderation">) {
  return <Suspense fallback={<AdminSkeleton />}><Moderation {...props} /></Suspense>;
}

async function Moderation({ searchParams }: PageProps<"/admin/moderation">) {
  const { locale, tx } = await requireAdmin(PATH);
  const search = await searchParams;
  const id = typeof search.photo === "string" ? search.photo : undefined;
  const q = typeof search.q === "string" ? search.q.trim().slice(0, 200) : "";
  const address = (tab: string, page: number, photo?: string) => withParams(PATH, { q }, { tab, page: page > 1 ? page : undefined, photo });
  const asked = TABS.find((t) => t === search.tab);
  const found = !asked && id ? await photoStatus(id) : undefined;
  if (found) redirect(address(found, 1, id)); // a link to a photo alone: the tab stays open after the photo leaves it
  const tab = asked ?? "pending";
  const { rows, total, page, pages, counts, photo, next } = await reviewQueue(tab, Number(/^[1-9]\d{0,6}$/.exec(String(search.page))?.[0] ?? 1), id, q);
  const [shared, copy] = [adminCopy[locale], moderationCopy[locale]];
  const at = rows.findIndex((p) => p.id === photo?.id);
  const step = (to: number) => rows[to] && address(tab, page, rows[to].id);
  const space = photo && tx(photo.space.title);
  const alt = space && fmt(copy.alt, { space });
  return (
    <AdminPage title={overviewCopy[locale].reviewPhotos}>
      <Tabs label={shared.nav.moderation} items={TABS.map((t) => ({ href: address(t, 1), label: t === "all" ? shared.all : shared.photo[t], count: t === "all" ? Object.values(counts).reduce((sum, n) => sum + n, 0) : counts[t] ?? 0, active: t === tab }))} />
      <Toolbar copy={shared} fields={[{ name: "q", label: shared.search }]} />
      {q && !rows.length ? <Empty icon="search" title={shared.noResults}><p>{shared.noResultsHint}</p></Empty> : !photo || !space || !alt ? <Empty icon={tab === "pending" ? "check" : "photo"} title={copy.empty[tab].title}><p>{copy.empty[tab].body}</p></Empty> : (
        <div className="adm-split">
          <div>
            {/* One column: the list scrolls by itself, so the photo and its buttons stay near. */}
            <ul aria-label={tab === "all" ? shared.all : shared.photo[tab]} className="adm-queue max-[1100px]:-m-1 max-[1100px]:max-h-[266px] max-[1100px]:overflow-auto max-[1100px]:p-1 max-[720px]:max-h-[200px]">
              {rows.map((p) => (
                <li key={p.id}>
                  <Link href={address(tab, page, p.id)} scroll={false} aria-current={p.id === photo.id ? "true" : undefined}>
                    <PhotoImage src={p.thumb} alt="" width={132} height={96} missing={copy.noImage} className="adm-thumb" />
                    <span>{tx(p.space.title)}<small>{p.user?.name ?? copy.deletedUser} · {formatDayMonth(p.createdAt, locale, true)}</small></span>
                    {tab === "all" && <Status value={p.status} labels={shared.photo} />}
                  </Link>
                </li>
              ))}
            </ul>
            <Pager total={total} page={page} pages={pages} href={(to) => address(tab, to)} copy={shared} />
          </div>
          <section aria-labelledby="photo-title" className="adm-panel">
            <div className="adm-heading flex-nowrap! items-start!">
              <h2 id="photo-title">{space}</h2>
              <PhotoSteps previous={step(at - 1)} next={step(at + 1)} labels={{ previous: copy.previousPhoto, next: copy.nextPhoto }} />
            </div>
            {photo.preview && photo.large && photo.original
              ? <PhotoZoom preview={photo.preview} large={photo.large} original={photo.original} alt={alt} title={space} copy={copy} close={shared.close} />
              : <><div className="adm-inspect aspect-4/3 max-h-[460px] max-[1100px]:max-h-[320px]"><PhotoImage src={null} alt={alt} width={1000} height={750} missing={copy.noImage} className="size-full" /></div><Note>{copy.gone}</Note></>}
            <PhotoDecision id={photo.id} status={photo.status} canApprove={Boolean(photo.preview)} about={space} next={tab !== "pending" || q ? null : next && tx(next)} copy={copy} cancel={shared.cancel} />
            <dl className="adm-facts mt-4! mb-0!">
              <div><dt>{shared.col.status}</dt><dd><Status value={photo.status} labels={shared.photo} /></dd></div>
              <div><dt>{shared.col.space}</dt><dd>{photo.space.id ? <RecordLink kind="space" id={photo.space.id}>{space}</RecordLink> : space}</dd></div>
              <div><dt>{copy.user}</dt><dd>{photo.user ? <RecordLink kind="user" id={photo.user.id}>{photo.user.name}</RecordLink> : copy.deletedUser}</dd></div>
              <div><dt>{copy.uploaded}</dt><dd>{formatDate(photo.createdAt, locale)}</dd></div>
              {photo.status !== "pending" && <>
                <div><dt>{copy.decided}</dt><dd>{photo.decidedAt ? formatDate(photo.decidedAt, locale) : shared.unknown}</dd></div>
                <div><dt>{copy.decidedBy}</dt><dd>{photo.decidedBy ?? shared.unknown}</dd></div>
              </>}
              {photo.reason && <div><dt>{copy.reason}</dt><dd>{photo.reason}</dd></div>}
            </dl>
          </section>
        </div>
      )}
    </AdminPage>
  );
}
