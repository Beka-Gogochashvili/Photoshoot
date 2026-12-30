"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { AdminIcon, type AdminIconName } from "@/components/admin/icon";
import type { AdminCopy } from "@/i18n/admin/common";
import type { reportsCopy } from "@/i18n/admin/reports";
import { fmt } from "@/i18n/format";
import type { FoundGroup } from "@/modules/admin/search";

type Section = keyof AdminCopy["nav"];
/** Pages of the panel, with the words people look for them by in either language. */
const SECTIONS: { name: Section; href: string; icon: AdminIconName; words: string }[] = [
  { name: "overview", href: "/admin", icon: "overview", words: "overview dashboard home statistics მიმოხილვა მთავარი სტატისტიკა" },
  { name: "bookings", href: "/admin/bookings", icon: "bookings", words: "bookings reservations orders calendar ჯავშნები დაჯავშნა შეკვეთები" },
  { name: "finances", href: "/admin/finances", icon: "finances", words: "finances money payments transactions refunds payouts commission ფინანსები ფული გადახდები ტრანზაქციები თანხა დაბრუნება გადარიცხვა საკომისიო" },
  { name: "moderation", href: "/admin/moderation", icon: "photo", words: "moderation photo review approve reject მოდერაცია ფოტოების შემოწმება დადასტურება უარყოფა" },
  { name: "spaces", href: "/admin/spaces", icon: "spaces", words: "spaces catalog listings studios სივრცეები კატალოგი სტუდიები განცხადებები" },
  { name: "partners", href: "/admin/partners", icon: "users", words: "partners hosts owners catalog პარტნიორები მასპინძლები მფლობელები კატალოგი" },
  { name: "shootPhotos", href: "/admin/shootPhotos", icon: "shoot", words: "shoot photos images gallery გადაღების ფოტოები სურათები გალერეა" },
  { name: "disputes", href: "/admin/disputes", icon: "disputes", words: "disputes cases complaints დავები საჩივრები" },
  { name: "activity", href: "/admin/activity", icon: "clock", words: "recent activity log history audit ბოლო აქტივობა ისტორია ჟურნალი" },
  { name: "reports", href: "/admin/reports", icon: "reports", words: "reports csv export download ანგარიშგება ანგარიში ექსპორტი ჩამოტვირთვა" },
  { name: "settings", href: "/admin/settings", icon: "settings", words: "settings preferences theme language პარამეტრები თემა ენა" },
  { name: "user", href: "/admin/user", icon: "users", words: "users people customers admins roles მომხმარებლები ადამიანები კლიენტები ადმინები როლები" },
  { name: "session", href: "/admin/session", icon: "sessions", words: "sessions devices logins სესიები მოწყობილობები შესვლა" },
  { name: "account", href: "/admin/account", icon: "accounts", words: "accounts passwords google ანგარიშები პაროლები" },
  { name: "verification", href: "/admin/verification", icon: "verification", words: "verifications codes email დადასტურებები კოდები" },
];
const ICONS: Record<FoundGroup["name"], AdminIconName> = { spaces: "spaces", partners: "users", user: "person", bookings: "bookings", transactions: "finances" };
const MIN = 2;

const never = () => () => {};
const shortcut = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K");

/** Search over the whole panel. Opens with Ctrl K or ⌘K. */
export function AdminSearch({ copy, texts }: { copy: AdminCopy; texts: (typeof reportsCopy)["en"]["search"] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(0);
  const [answer, setAnswer] = useState<{ q: string; groups?: FoundGroup[] } | null>(null); // without groups: it failed
  const [attempt, setAttempt] = useState(0);
  const keys = useSyncExternalStore(never, shortcut, () => "Ctrl K");
  const q = typed.trim();
  const asks = q.length >= MIN;
  const current = asks && answer?.q === q ? answer : null; // never the answer to an older text

  const open = () => { if (!dialog.current?.open) dialog.current?.showModal(); };
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== "KeyK") return; // `code`: the same key on a Georgian keyboard
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (q.length < MIN) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/admin/search?q=${encodeURIComponent(q)}`, { signal: stop.signal, cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        setAnswer({ q, groups: await response.json() });
      } catch {
        if (!stop.signal.aborted) setAnswer({ q });
      }
    }, 250);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [q, attempt]);

  const wanted = q.toLowerCase();
  const groups = [
    { key: "sections", title: texts.sections, items: SECTIONS.filter((s) => `${copy.nav[s.name]} ${s.words}`.toLowerCase().includes(wanted)).map((s) => ({ key: s.name, href: s.href, icon: s.icon, title: copy.nav[s.name], note: "" })) },
    ...(current?.groups ?? []).map((g) => ({
      key: g.name,
      title: g.name === "transactions" ? copy.money.transactions : copy.nav[g.name],
      items: g.items.map((item, i) => ({ key: `${g.name}-${i}`, href: `#${item.kind}-${item.id}`, icon: ICONS[g.name], title: item.title, note: item.note })),
    })),
  ].filter((g) => g.items.length);
  const items = groups.flatMap((g) => g.items);
  const at = Math.min(active, items.length - 1);
  const failed = Boolean(current && !current.groups);
  const loading = asks && !current;

  const move = (to: number) => {
    setActive(to);
    list.current?.querySelectorAll('[role="option"]')[to]?.scrollIntoView({ block: "nearest" });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing || !items.length) return;
    if (e.key === "ArrowDown") move((at + 1) % items.length);
    else if (e.key === "ArrowUp") move((at - 1 + items.length) % items.length);
    else if (e.key === "Enter") list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.click();
    else return;
    e.preventDefault();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" onClick={open} aria-label={copy.search} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" className="adm-searchbtn"><AdminIcon name="search" /><span>{copy.search}</span><kbd>{keys}</kbd></button>
      <dialog ref={dialog} aria-labelledby="admin-search-title" onClose={() => { setTyped(""); setAnswer(null); setActive(0); }} onClick={(e) => e.target === e.currentTarget && close()} className="adm-dialog mt-[11dvh]!">
        <div className="adm-dialoghead">
          <h2 id="admin-search-title">{texts.title}</h2>
          <button type="button" onClick={close} aria-label={copy.close} title={copy.close} className="adm-icon"><AdminIcon name="close" /></button>
        </div>
        <input
          type="text"
          role="combobox"
          autoFocus
          aria-label={copy.search}
          aria-expanded={items.length > 0}
          aria-controls="admin-search-results"
          aria-autocomplete="list"
          aria-activedescendant={items.length ? `admin-search-${items[at].key}` : undefined}
          aria-describedby={asks ? undefined : "admin-search-hint"}
          value={typed}
          onChange={(e) => { setTyped(e.target.value); setActive(0); }}
          onKeyDown={onKeyDown}
          placeholder={texts.placeholder}
          maxLength={100}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="adm-input"
        />
        {!asks && <p id="admin-search-hint" className="adm-muted mt-3 text-[0.8125rem]">{texts.hint}</p>}
        <div ref={list} id="admin-search-results" role="listbox" aria-label={copy.search} aria-busy={loading} className="adm-results mt-3">
          {groups.map((g) => (
            <div key={g.key} role="group" aria-labelledby={`admin-search-group-${g.key}`}>
              <h3 id={`admin-search-group-${g.key}`} role="presentation">{g.title}</h3>
              {g.items.map((item) => {
                const index = items.indexOf(item);
                // A plain link for a record: it only changes the hash, which opens the record's dialog.
                const Item = item.href.startsWith("#") ? "a" : Link;
                return (
                  <Item key={item.key} id={`admin-search-${item.key}`} role="option" aria-selected={index === at} tabIndex={-1} href={item.href} onClick={close} onMouseMove={() => index !== active && setActive(index)} className="adm-result">
                    <AdminIcon name={item.icon} size={17} /><span className="min-w-[9ch]">{item.title}</span>{item.note && <small>{item.note}</small>}
                  </Item>
                );
              })}
            </div>
          ))}
        </div>
        {loading && <div aria-hidden="true" className="grid gap-4 px-2.5 py-3">{[62, 78, 54].map((w) => <span key={w} className="adm-bone" style={{ width: `${w}%` }} />)}</div>}
        {failed && <div role="alert" className="px-2.5 py-3"><p className="adm-error mt-0!">{texts.failed}</p><button type="button" onClick={() => { setAnswer(null); setAttempt(attempt + 1); dialog.current?.querySelector("input")?.focus(); }} className="adm-btn mt-3">{copy.retry}</button></div>}
        {current?.groups && !items.length && <p className="adm-muted px-2.5 py-3">{copy.noResults}</p>}
        <p role="status" className="sr-only">{loading ? copy.shell.loading : current?.groups ? (items.length ? fmt(texts.found, { count: items.length }) : copy.noResults) : ""}</p>
      </dialog>
    </>
  );
}
