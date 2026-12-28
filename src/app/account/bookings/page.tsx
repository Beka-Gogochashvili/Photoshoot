import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountEmpty, AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "My bookings" };

// shortcut: always empty, because nothing can be booked yet; list the person's bookings once they are stored.
export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <AccountPage path="/account/bookings" title={(copy) => copy.account.bookings}>
        {({ copy }) => <AccountEmpty text={copy.account.bookingsEmpty} cta={copy.account.explore} />}
      </AccountPage>
    </Suspense>
  );
}
