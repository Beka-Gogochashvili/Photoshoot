import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AdminAction } from "@/components/admin/action";
import { AdminFilters, type AccessName } from "@/components/admin/filters";
import { AdminIcon } from "@/components/admin/icon";
import { AdminPage, AdminSkeleton, adminMetadata, requireAdmin } from "@/components/admin/page";
import { RecordActions } from "@/components/admin/record";
import { Avatar, DataTable, Empty, Pager, RecordLink, type Column } from "@/components/admin/ui";
import { browserName, formatDate, formatDayMonth, isPast, tableHref } from "@/app/admin/format";
import { adminCopy } from "@/i18n/admin/common";
import { peopleCopy } from "@/i18n/admin/people";
import { fmt } from "@/i18n/format";
import { deleteRow } from "@/modules/admin/actions";
import { isCollection, type Row } from "@/modules/admin/collections";
import { accountChanges, currentSessionId, partnersOf, peopleById } from "@/modules/admin/people";
import { endOwnSession } from "@/modules/admin/people-actions";
import { purposeOf } from "@/modules/admin/people-rules";
import { parseListQuery } from "@/modules/admin/query";
import { listRows } from "@/modules/admin/repository";

const ICON = { user: "users", session: "sessions", account: "accounts", verification: "verification" } as const;

type Props = PageProps<"/admin/[collection]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return adminMetadata((await params).collection);
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Table {...props} />
    </Suspense>
  );
}

/** Users, sessions, accounts and verifications. */
async function Table({ params, searchParams }: Props) {
  const { collection: name } = await params;
  const i18n = await requireAdmin(`/admin/${name}`);
  if (!isCollection(name) || name === "spaces" || name === "shootPhotos") notFound(); // those two have pages of their own
  const query = parseListQuery(name, await searchParams);
  const { filters, sort, dir } = query;
  const { rows, total, page, pages } = await listRows(name, query);
  const ids = rows.map((r) => r.id);
  const [people, partners, changes, current] = await Promise.all([
    peopleById(name === "user" ? ids : [...rows.map((r) => r.userId), filters.userId]),
    name === "user" ? partnersOf(ids) : null,
    name === "account" ? accountChanges(ids) : null,
    name === "session" ? currentSessionId() : null,
  ]);
  const { locale, copy: { admin: copy } } = i18n;
  const [shared, texts] = [adminCopy[locale], peopleCopy[locale]];
  const { col } = shared;
  const { fields } = copy;

  const sortable = (label: string, key: string): Column => {
    const sorted = sort === key || (sort === "id" && key === "createdAt"); // IDs run in the order of creation
    return { label, sort: { href: tableHref(name, { filters, sort: key, dir: sorted && dir === "asc" ? "desc" : "asc" }), dir: sorted ? dir : undefined } };
  };
  const day = (iso: Row[string] | undefined) => (iso ? <time dateTime={String(iso)} title={formatDate(String(iso), locale)} className="whitespace-nowrap">{formatDayMonth(String(iso), locale, true)}</time> : "—");
  const state = (good: boolean, yes: string, no: string) => <span className="adm-status" data-tone={good ? "ok" : undefined}>{good ? yes : no}</span>;
  const until = (row: Row) => <span className="grid justify-items-start gap-1">{day(row.expiresAt)}{state(!isPast(String(row.expiresAt)), shared.partner.active, shared.booking.expired)}</span>;
  const calledOwner = (row: Row) => people.get(String(row.userId))?.name ?? shared.unknown;
  const owner = (row: Row) => {
    const person = people.get(String(row.userId));
    return person ? <><RecordLink kind="user" id={person.id}>{person.name}</RecordLink><span className="adm-sub">{person.email}</span></> : <span className="adm-muted">{shared.unknown}</span>;
  };
  const record = (row: Row, text: ReactNode) => <Link href={`/admin/${name}/${row.id}`} className="adm-jump">{text}</Link>;
  const actions: Column = { label: col.actions, end: true };

  const tables: Record<AccessName, { columns: Column[]; cells: (row: Row) => ReactNode[] }> = {
    user: {
      columns: [sortable(fields.name, "name"), sortable(col.email, "email"), sortable(fields.role, "role"), sortable(texts.registered, "createdAt"), actions],
      cells: (row) => {
        const partner = partners?.get(row.id);
        const called = String(row.name || row.email);
        return [
          <span key="name" className="adm-lead"><Avatar name={called} image={people.get(row.id)?.image} /><span className="min-w-24!"><RecordLink kind="user" id={row.id}>{called}</RecordLink></span></span>,
          <span key="email" className="grid justify-items-start gap-1">{row.email}{state(row.emailVerified === true, texts.verified, texts.unverified)}</span>,
          <span key="role">{(copy.values as Record<string, string>)[String(row.role)] ?? "—"}{partner && <span className="adm-sub"><RecordLink kind="partner" id={partner.id}>{partner.name}</RecordLink></span>}</span>,
          day(row.createdAt),
          <RecordActions key="actions" name={name} row={row} i18n={i18n} compact />,
        ];
      },
    },
    session: {
      columns: [{ label: copy.values.user }, sortable(texts.device, "userAgent"), sortable(col.created, "createdAt"), sortable(fields.expiresAt, "expiresAt"), actions],
      cells: (row) => {
        const own = row.id === current;
        const ip = /[1-9a-f]/i.test(String(row.ipAddress ?? "")) && row.ipAddress; // Better Auth writes zeros when it doesn't know
        return [
          owner(row),
          <span key="device" title={String(row.userAgent ?? "")}>{record(row, row.userAgent ? browserName(String(row.userAgent)).slice(0, 60) : shared.unknown)}<span className="adm-sub">{[own && texts.thisDevice, ip].filter(Boolean).join(" · ")}</span></span>,
          day(row.createdAt),
          until(row),
          <AdminAction
            key="revoke"
            action={own ? endOwnSession : deleteRow.bind(null, "session", row.id, false)}
            label={texts.revoke}
            about={calledOwner(row)}
            question={own ? texts.revokeSelf : fmt(texts.revokeConfirm, { name: calledOwner(row) })}
            cancel={copy.cancel}
            pendingLabel={copy.working}
            done={texts.revoked}
            errors={copy.errors}
          />,
        ];
      },
    },
    account: {
      columns: [{ label: copy.values.user }, sortable(fields.providerId, "providerId"), sortable(texts.linked, "createdAt"), { label: texts.changed }, actions],
      cells: (row) => [
        owner(row),
        record(row, (copy.values as Record<string, string>)[String(row.providerId)] ?? String(row.providerId)),
        day(row.createdAt),
        day(changes?.get(row.id)),
        <RecordActions key="actions" name={name} row={{ ...row, email: calledOwner(row) }} i18n={i18n} compact />, // named after the person, not after an ID
      ],
    },
    verification: {
      columns: [{ label: texts.purpose }, sortable(col.created, "createdAt"), sortable(fields.expiresAt, "expiresAt"), actions],
      cells: (row) => {
        const { purpose, email } = purposeOf(String(row.identifier));
        const called = texts.purposes[purpose];
        return [
          <span key="purpose">{record(row, called)}{email && <span className="adm-sub">{email}</span>}</span>,
          day(row.createdAt),
          until(row),
          <AdminAction
            key="delete"
            action={deleteRow.bind(null, "verification", row.id, false)}
            label={copy.delete}
            about={email ?? called}
            icon="delete"
            question={copy.deleteConfirm.verification}
            cancel={copy.cancel}
            pendingLabel={copy.working}
            done={copy.deleted}
            errors={copy.errors}
          />,
        ];
      },
    },
  };
  const { columns, cells } = tables[name];
  const filtered = Object.keys(filters).length > 0;

  return (
    <AdminPage title={shared.nav[name]} actions={(name === "user" || name === "account") && <Link href={`/admin/${name}/new`} className="adm-btn" data-kind="main"><AdminIcon name="add" size={16} />{copy.create}</Link>}>
      <AdminFilters name={name} query={query} copy={copy} verification={texts.verification} people={Object.fromEntries([...people].map(([id, p]) => [id, p.name]))} />
      {rows.length > 0 ? <DataTable label={shared.nav[name]} columns={columns} rows={rows.map((row) => ({ id: row.id, cells: cells(row) }))} />
        : filtered ? <Empty icon="search" title={shared.noResults}><p>{shared.noResultsHint}</p></Empty>
        : <Empty icon={ICON[name]} title={copy.empty}><p>{texts.empty[name]}</p></Empty>}
      <Pager total={total} page={page} pages={pages} href={(to) => tableHref(name, { ...query, page: to })} copy={shared} />
    </AdminPage>
  );
}
