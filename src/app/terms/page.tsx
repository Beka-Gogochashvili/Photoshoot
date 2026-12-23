import type { Metadata } from "next";
import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Terms" };

export default function Page() {
  return (
    <Suspense>
      <ComingSoon title={(copy) => copy.footer.terms} body={(copy) => copy.soon.terms} />
    </Suspense>
  );
}
