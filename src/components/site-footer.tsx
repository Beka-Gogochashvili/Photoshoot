import Link from "next/link";
import { getI18n } from "@/lib/locale";

export async function SiteFooter() {
  const { copy } = await getI18n();

  return (
    <footer className="mt-16 border-t border-rule px-pad py-12">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex max-w-md flex-col gap-2">
          <span className="display text-2xl">FrameSpot</span>
          <p className="text-muted">{copy.footer.tagline}</p>
        </div>
        <div className="flex flex-col gap-1 text-[15px] md:items-end">
          <Link href="/#locations" className="inline-flex min-h-11 items-center underline underline-offset-6 hover:text-wine">
            {copy.home.allLocations}
          </Link>
          <p className="text-sm text-muted">{copy.footer.rights}</p>
        </div>
      </div>
    </footer>
  );
}
