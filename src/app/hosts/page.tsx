import type { Metadata } from "next";
import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "For hosts" };

export default function Page() {
  return (
    <Suspense>
      <ComingSoon title={(copy) => copy.footer.hosts} body={(copy) => copy.soon.hosts} />
    </Suspense>
  );
}
