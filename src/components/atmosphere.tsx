import { AtmosphereCarousel } from "@/components/atmosphere-carousel";
import type { I18n } from "@/lib/locale";

/** Style filters over the listings, each with a photo of a listing that filter returns. */
const ATMOSPHERES = [
  { key: "luxury", href: "/spaces?style=luxury", photo: "/images/demo/royal-pavilion/01.webp" },
  { key: "vintage", href: "/spaces?style=vintage", photo: "/images/demo/casa-loma/01.webp" },
  { key: "botanical", href: "/spaces?style=botanical", photo: "/images/demo/kew-palm/06.webp" },
  { key: "industrial", href: "/spaces?style=industrial", photo: "/images/demo/battersea/03.webp" },
] as const;

export function Atmosphere({ i18n }: { i18n: I18n }) {
  const { atmosphere, atmospheres } = i18n.copy.landing;
  return <AtmosphereCarousel items={ATMOSPHERES.map((a) => ({ ...a, title: atmospheres[a.key] }))} copy={atmosphere} />;
}
