import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDayMonth } from "@/app/admin/format";
import { Toolbar } from "@/components/admin/controls";
import { AdminIcon } from "@/components/admin/icon";
import { PhotoImage } from "@/components/admin/moderation-image";
import { AdminPage, AdminSkeleton, requireAdmin } from "@/components/admin/page";
import { RecordActions } from "@/components/admin/record";
import { DataTable, Empty, Pager, RecordLink, Status, withParams } from "@/components/admin/ui";
import { adminCopy } from "@/i18n/admin/common";
import { moderationCopy } from "@/i18n/admin/moderation";
import { parseListQuery } from "@/modules/admin/query";
import { listShootPhotos, spacesWithPhotos } from "@/modules/photos/review";

export const metadata: Metadata = { title: "Shoot photos · Admin", robots: { index: false } };

const PATH = "/admin/shootPhotos";

export default function Page(props: PageProps<"/admin/shootPhotos">) {
  return <Suspense fallback={<AdminSkeleton />}><ShootPhotos {...props} /></Suspense>;
}

async function ShootPhotos({ searchParams }: PageProps<"/admin/shootPhotos">) {
  const i18n = await requireAdmin(PATH);
  const { locale, tx, copy: { admin: words } } = i18n;
  const search = await searchParams;
  const query = parseListQuery("shootPhotos", search);
  const [{ rows, total, page, pages }, spaces] = await Promise.all([listShootPhotos(query), spacesWithPhotos()]);
  const [shared, copy] = [adminCopy[locale], moderationCopy[locale]];
  const sort = (name: string) => {
    const dir = query.sort === name ? query.dir : undefined;
    return { href: withParams(PATH, search, { sort: name, dir: dir === "desc" ? "asc" : "desc" }), dir };
  };
  return (
    <AdminPage title={shared.nav.shootPhotos} actions={<Link href={`${PATH}/new`} className="adm-btn" data-kind="main"><AdminIcon name="add" size={16} />{words.create}</Link>}>
      <Toolbar
        copy={shared}
        fields={[
          { name: "userId", label: copy.userSearch },
          { name: "slug", label: shared.col.space, options: [...spaces].map(([value, { title }]) => ({ value, label: tx(title) })) },
          { name: "status", label: shared.col.status, options: Object.entries(shared.photo).map(([value, label]) => ({ value, label })) },
          { name: "createdAt_from", label: copy.uploadedFrom, date: true },
          { name: "createdAt_to", label: copy.uploadedTo, date: true },
        ]}
      />
      {rows.length === 0 ? (Object.keys(query.filters).length > 0
        ? <Empty icon="search" title={shared.noResults}><p>{shared.noResultsHint}</p></Empty>
        : <Empty icon="shoot" title={copy.empty.all.title}><p>{copy.empty.all.body}</p></Empty>
      ) : (
        <DataTable
          label={shared.nav.shootPhotos}
          columns={[{ label: shared.col.space, sort: sort("slug") }, { label: shared.col.status, sort: sort("status") }, { label: copy.user }, { label: copy.uploaded, sort: sort("createdAt") }, { label: shared.col.actions, end: true }]}
          rows={rows.map((p) => {
            const space = tx(p.space.title);
            return {
              id: p.id,
              cells: [
                <Link key="photo" href={`${PATH}/${p.id}`} className="adm-lead adm-jump wrap-break-word!">
                  <PhotoImage src={p.thumb} alt="" width={132} height={96} missing={copy.noImage} className="adm-thumb" />
                  <span>{space}<small title={p.id} className="adm-sub">{shared.col.id} …{p.id.slice(-6)}</small></span>
                </Link>,
                <Status key="status" value={p.status} labels={shared.photo} />,
                p.user ? <RecordLink key="user" kind="user" id={p.user.id}>{p.user.name}</RecordLink> : copy.deletedUser,
                <time key="date" dateTime={p.createdAt} className="whitespace-nowrap">{formatDayMonth(p.createdAt, locale, true)}</time>,
                <span key="actions" className="contents">
                  <Link href={`/admin/moderation?tab=${p.status}&photo=${p.id}`} aria-label={`${copy.review}: ${space}`} title={copy.review} className="adm-icon"><AdminIcon name="photo" /></Link>
                  <RecordActions name="shootPhotos" row={{ id: p.id, title: space, status: p.status, decidedAt: p.decidedAt }} i18n={i18n} compact />
                </span>,
              ],
            };
          })}
        />
      )}
      <Pager total={total} page={page} pages={pages} href={(to) => withParams(PATH, search, { page: to })} copy={shared} />
    </AdminPage>
  );
}
