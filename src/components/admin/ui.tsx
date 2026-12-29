import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import type { AdminCopy } from "@/i18n/admin/common";
import { fmt } from "@/i18n/format";
import type { RecordKind } from "@/components/admin/record-link";

/** The panel's building blocks. All work in server and client components. */

type Tone = "ok" | "wait" | "bad";
/** What a status means, whatever it belongs to. The rest is neutral. */
const tones: Record<string, Tone> = {
  approved: "ok", published: "ok", active: "ok", confirmed: "ok", completed: "ok", paid: "ok", transferred: "ok", resolved: "ok",
  pending: "wait", pending_review: "wait", in_review: "wait", open: "wait", due: "wait", pending_payment: "wait", awaiting_host: "wait", partially_refunded: "wait",
  rejected: "bad", suspended: "bad", failed: "bad", refunded: "bad", declined: "bad", cancelled_by_guest: "bad", cancelled_by_host: "bad", overdue: "bad",
};
export const toneOf = (status: string) => tones[status];

/** A status as a chip. `labels`: one of the status groups of the shared texts, e.g. copy.payment. An unknown word is shown as it is. */
export function Status({ value, labels }: { value: string | null | undefined; labels: Record<string, string> }) {
  return value ? <span className="adm-status" data-tone={tones[value]}>{labels[value] ?? value}</span> : <span className="adm-muted">—</span>;
}

/** Opens a record in a dialog over the page that is open. */
export function RecordLink({ kind, id, children, className = "adm-jump" }: { kind: RecordKind; id: string; children: ReactNode; className?: string }) {
  return <a href={`#${kind}-${id}`} className={className}>{children}</a>;
}

export function Heading({ children, id, link, level = 2 }: { children: ReactNode; id?: string; link?: { href: string; label: string; about: string }; level?: 2 | 3 }) {
  const H = `h${level}` as const;
  return (
    <div className="adm-heading">
      <H id={id}>{children}</H>
      {link && <Link href={link.href} aria-label={`${link.label}: ${link.about}`} className="adm-link">{link.label}</Link>}
    </div>
  );
}

export function Empty({ icon = "info", title, children }: { icon?: AdminIconName; title: string; children?: ReactNode }) {
  return <div className="adm-empty"><AdminIcon name={icon} /><strong>{title}</strong>{children}</div>;
}

export function Note({ icon = "info", tone, children, role }: { icon?: AdminIconName; tone?: Tone; children: ReactNode; role?: "status" | "alert" }) {
  return <p role={role} className="adm-note" data-tone={tone}><AdminIcon name={icon} /><span>{children}</span></p>;
}

export function Avatar({ name, image, size = 34 }: { name: string; image?: string | null; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("");
  return (
    <span aria-hidden="true" className="adm-avatar" style={{ "--size": `${size}px` } as React.CSSProperties}>
      {image ? <Image src={image} alt="" width={size} height={size} unoptimized referrerPolicy="no-referrer" /> : initials || "?"}
    </span>
  );
}

/** A small picture in a row, or an icon in its place. */
export function Thumb({ src, icon = "noImage" }: { src?: string | null; icon?: AdminIconName }) {
  return src ? <Image src={src} alt="" width={74} height={74} unoptimized={!src.startsWith("/")} className="adm-thumb" /> : <span className="adm-thumb"><AdminIcon name={icon} /></span>;
}

/** The main figures of a record. `value`: ready to read, e.g. money(…). `note`: what it covers. */
export function Figures({ items }: { items: { label: string; value: ReactNode; note?: string }[] }) {
  return <dl className="adm-figures">{items.map((i) => <div key={i.label}><dt>{i.label}</dt><dd>{i.value}{i.note && <><br /><small>{i.note}</small></>}</dd></div>)}</dl>;
}

/** Name and value on one line each: a receipt, or the details of a record. */
export function Details({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <dl className="adm-receipt">{items.map((i) => <div key={i.label}><dt>{i.label}</dt><dd>{i.value}</dd></div>)}</dl>;
}

export function Tabs({ label, items }: { label: string; items: { href: string; label: string; count?: number | null; active: boolean }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="adm-tabs">
        {items.map((t) => <li key={t.href}><Link href={t.href} scroll={false} aria-current={t.active ? "page" : undefined}>{t.label}{typeof t.count === "number" && ` · ${t.count}`}</Link></li>)}
      </ul>
    </nav>
  );
}

export interface Column {
  label: string;
  num?: boolean;
  end?: boolean; // buttons, at the right edge
  sort?: { href: string; dir?: "asc" | "desc" }; // `dir`: how it is sorted now
}
/** A table that turns into cards on narrow screens. The first cell names the record. */
export function DataTable({ label, columns, rows }: { label: string; columns: Column[]; rows: { id: string; cells: ReactNode[] }[] }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="adm-region">
      <table className="adm-table">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} scope="col" data-num={c.num || undefined} aria-sort={c.sort?.dir && (c.sort.dir === "asc" ? "ascending" : "descending")}>
                {c.sort ? <Link href={c.sort.href} scroll={false}>{c.label}<AdminIcon name={c.sort.dir === "asc" ? "up" : "down"} size={14} /></Link> : c.end ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {row.cells.map((cell, i) => <td key={i} data-label={columns[i].label} data-num={columns[i].num || undefined} data-end={columns[i].end || undefined}>{columns[i].end ? <div>{cell}</div> : cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** How many records there are, and the way to the other pages. */
export function Pager({ total, page, pages, href, copy, children }: { total: number; page: number; pages: number; href: (page: number) => string; copy: AdminCopy; children?: ReactNode }) {
  return (
    <div className="adm-pager">
      <p id="admin-count" tabIndex={-1}>{fmt(copy.records, { count: total })}</p>
      {children}
      {pages > 1 && (
        <nav aria-label={copy.pages}>
          {page > 1 && <Link href={href(page - 1)} className="adm-btn">{copy.previous}</Link>}
          <span>{fmt(copy.pageOf, { page, pages })}</span>
          {page < pages && <Link href={href(page + 1)} className="adm-btn">{copy.next}</Link>}
        </nav>
      )}
    </div>
  );
}

/** The current address with some parameters changed; an empty or missing value removes one. Goes back to page 1 unless `page` is given. */
export function withParams(path: string, now: Record<string, string | string[] | undefined>, change: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...now, page: undefined, ...change })) if (value !== undefined && value !== "" && !Array.isArray(value)) params.set(key, String(value));
  return `${path}${params.size ? `?${params}` : ""}`;
}
