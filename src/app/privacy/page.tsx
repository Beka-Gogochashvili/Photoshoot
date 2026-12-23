import type { Metadata } from "next";
import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return (
    <Suspense>
      <ComingSoon title={(copy) => copy.footer.privacy} body={(copy) => copy.soon.privacy} />
    </Suspense>
  );
}
