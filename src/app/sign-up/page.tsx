import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Create an account" };

export default function Page({ searchParams }: PageProps<"/sign-up">) {
  return (
    <Suspense fallback={<div className="min-h-[70vh] bg-bg" />}>
      <AuthPage mode="sign-up" searchParams={searchParams} />
    </Suspense>
  );
}
