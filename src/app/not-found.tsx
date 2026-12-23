import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

/** Next's own 404 follows the system theme, not the site's, and is English only. */
export default function NotFound() {
  return (
    <Suspense>
      <ComingSoon title={(copy) => copy.notFound.title} body={(copy) => copy.notFound.body} />
    </Suspense>
  );
}
