"use client";

/**
 * Marks the visible route for page-scoped CSS (`html:has([data-route-active="x"])`).
 * With cacheComponents, Next keeps visited routes mounted but hidden in <Activity>, so a plain
 * `:has(.page-class)` would keep matching after navigating away. The attribute is in the
 * server HTML (correct first paint); the ref cleanup drops it while the route is hidden and
 * the ref sets it again when the route is shown.
 */
export function RouteScope({ name }: { name: string }) {
  return (
    <span
      hidden
      data-route-active={name}
      ref={(el) => {
        el?.setAttribute("data-route-active", name);
        return () => el?.removeAttribute("data-route-active");
      }}
    />
  );
}
