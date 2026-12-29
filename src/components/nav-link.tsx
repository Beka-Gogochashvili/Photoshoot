"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps } from "react";
import { shutter } from "@/components/cinema/shutter";

/**
 * A header link. From the home page a plain click goes through the camera shutter; everywhere else, for modified
 * clicks and with reduced motion it is an ordinary link (Next calls onNavigate only for clicks it would handle itself).
 */
export function NavLink({ href, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  const pathname = usePathname();
  // Opens the shutter again once the page it went to is on screen (the shutter itself stops waiting after a while).
  const arrived = useRef<() => void>(undefined);
  useEffect(() => arrived.current?.(), [pathname]);

  const open = (event: { preventDefault: () => void }) => {
    if (location.pathname !== "/" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const url = new URL(href, location.href);
    const samePage = url.pathname === location.pathname;
    const section = samePage && url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (url.hash && samePage && !section) return;
    event.preventDefault();
    void shutter.capture(() => {
      if (section) {
        if (location.hash !== url.hash) history.pushState(null, "", url.hash);
        section.scrollIntoView({ behavior: "instant" });
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      } else if (samePage) {
        scrollTo({ top: 0, behavior: "instant" });
        if (location.hash || location.search) router.push(href, { scroll: false });
      } else {
        return new Promise<void>((resolve) => {
          arrived.current = resolve;
          router.push(href);
        });
      }
    });
  };
  return <Link href={href} onNavigate={open} {...rest} />;
}
