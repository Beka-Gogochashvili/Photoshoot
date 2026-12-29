"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import type { AdminCopy } from "@/i18n/admin/common";

export interface AdminNavItem { href: string; label: string; icon: AdminIconName; also?: string; count?: ReactNode } // `also`: a second address the item stands for

/** The rounded frame around every admin page: header, menu, and the part that changes. */
export function AdminFrame({ mini, groups, labels, tools, identity, children }: {
  mini: boolean;
  groups: { title: string; items: AdminNavItem[] }[];
  labels: AdminCopy["shell"] & { skip: string; nav: string };
  tools: ReactNode;
  identity: ReactNode;
  children: ReactNode;
}) {
  const [folded, setFolded] = useState(mini);
  const pathname = usePathname();
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => { main.current?.scrollTo({ top: 0, behavior: "instant" }); }, [pathname]); // the page scrolls inside the frame, where the browser doesn't reset it
  const fold = () => {
    setFolded(!folded);
    // A cookie, so the server draws the right width at once.
    document.cookie = `admin-rail=${folded ? "" : "mini"}; path=/admin; max-age=31536000; samesite=lax`;
  };
  const within = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  return (
    <div className="adm">
      <a href="#admin-content" className="skip-link">{labels.skip}</a>
      <div className="adm-shell" data-mini={folded || undefined}>
        <header className="adm-top">
          <button type="button" popoverTarget="admin-menu" aria-label={labels.menu} className="adm-icon adm-menubtn"><AdminIcon name="menu" size={20} /></button>
          <Link href="/admin" className="adm-brand"><span aria-hidden="true" className="adm-mark" />FrameSpot</Link>
          {tools}
        </header>
        {/* On phones the menu is a popover: the browser closes it on Escape or a tap outside. */}
        <div id="admin-menu" popover="auto" className="adm-side" onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.matches(":popover-open") && e.currentTarget.hidePopover()}>
          <nav aria-label={labels.nav}>
            {groups.map(({ title, items }) => (
              <div key={title}>
                <h2>{title}</h2>
                <ul>
                  {items.map(({ href, label, icon, also, count }) => {
                    const here = within(href) || Boolean(also && within(also));
                    return (
                      <li key={href}>
                        <Link href={href} title={folded ? label : undefined} aria-label={folded ? label : undefined} aria-current={here ? (pathname === href ? "page" : "true") : undefined} className="adm-item">
                          <AdminIcon name={icon} size={17} />
                          <span>{label}</span>
                          {count}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="adm-sidefoot">
            <button type="button" onClick={fold} aria-expanded={!folded} aria-label={folded ? labels.expand : undefined} title={folded ? labels.expand : undefined} className="adm-item adm-fold">
              <AdminIcon name="panel" size={17} />
              <span>{labels.collapse}</span>
            </button>
            {identity}
          </div>
        </div>
        <div id="admin-content" ref={main} tabIndex={-1} className="adm-main">{children}</div>
      </div>
    </div>
  );
}
