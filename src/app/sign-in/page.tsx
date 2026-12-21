import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Sign in" };

export default function Page({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Suspense fallback={<div className="min-h-[70vh] bg-bg" />}>
      <AuthPage mode="sign-in" searchParams={searchParams} />
    </Suspense>
  );
}
