import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPage } from "@/components/account-page";
import { AvatarForm } from "@/components/avatar-form";
import { uploadsEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Profile" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <AccountPage path="/account" title={(copy) => copy.account.profile}>
        {({ copy }, user) => (
          <>
            <AvatarForm image={user.image} enabled={uploadsEnabled} copy={copy.photos} />
            <dl className="mt-8 max-w-[34rem] border-t border-line">
              {[[copy.auth.name, user.name], [copy.auth.email, user.email]].map(([label, value]) => value && (
                <div key={label} className="flex flex-col gap-1 border-b border-line py-4">
                  <dt className="text-sm text-fg-muted">{label}</dt>
                  <dd className="text-base [overflow-wrap:anywhere]">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="t-body mt-5 max-w-[44ch] text-fg-muted">{copy.account.profileNote}</p>
          </>
        )}
      </AccountPage>
    </Suspense>
  );
}
