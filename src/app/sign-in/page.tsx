import type { Metadata } from "next";
import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <Suspense>
      <ComingSoon title={(copy) => copy.nav.signIn} />
    </Suspense>
  );
}
