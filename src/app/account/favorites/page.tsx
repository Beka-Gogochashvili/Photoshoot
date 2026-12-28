import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountEmpty, AccountPage } from "@/components/account-page";
import { FavoritesList } from "@/components/favorites-list";
import { SpaceCard } from "@/components/space-card";
import type { I18n } from "@/lib/locale";
import { listSpaces } from "@/modules/spaces/repository";

export const metadata: Metadata = { title: "Favorites" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-bg" />}>
      <AccountPage path="/account/favorites" title={(copy) => copy.account.favorites}>
        {(i18n) => <Favorites i18n={i18n} />}
      </AccountPage>
    </Suspense>
  );
}

// shortcut: sends every listing's card and lets the browser pick the saved ones; query by slug once favourites are stored with the account.
async function Favorites({ i18n }: { i18n: I18n }) {
  const { account } = i18n.copy;
  const spaces = await listSpaces();
  return (
    <FavoritesList
      note={account.favoritesNote}
      label={account.favorites}
      empty={<AccountEmpty text={account.favoritesEmpty} cta={account.explore} />}
      cards={spaces.map((space) => ({ slug: space.slug, card: <SpaceCard space={space} i18n={i18n} heading="h2" /> }))}
    />
  );
}
