import type { LocalizedText } from "@/i18n/config";

export interface Term {
  slug: string;
  label: LocalizedText;
}

/** Seed taxonomy. Admin-managed in the database later (Phase 2). */
export const styles: Term[] = [
  { slug: "old-tbilisi", label: { ka: "ძველი თბილისი", en: "Old Tbilisi" } },
  { slug: "soviet-modernist", label: { ka: "საბჭოთა მოდერნიზმი", en: "Soviet modernist" } },
  { slug: "minimal", label: { ka: "მინიმალისტური", en: "Minimal" } },
  { slug: "industrial", label: { ka: "ინდუსტრიული", en: "Industrial" } },
  { slug: "botanical", label: { ka: "ბოტანიკური", en: "Botanical" } },
  { slug: "vintage", label: { ka: "ვინტაჟური", en: "Vintage" } },
  { slug: "rustic", label: { ka: "რუსტიკული", en: "Rustic" } },
  { slug: "luxury", label: { ka: "დიდებული ინტერიერები", en: "Grand interiors" } },
];

export const spaceTypes: Term[] = [
  { slug: "apartment", label: { ka: "ბინა", en: "Apartment" } },
  { slug: "studio", label: { ka: "ფოტოსტუდია", en: "Photo studio" } },
  { slug: "rooftop", label: { ka: "სახურავი", en: "Rooftop" } },
  { slug: "hotel", label: { ka: "სასტუმრო", en: "Boutique hotel" } },
  { slug: "restaurant", label: { ka: "რესტორანი / კაფე", en: "Restaurant / café" } },
  { slug: "garden", label: { ka: "ბაღი", en: "Garden" } },
  { slug: "winery", label: { ka: "მარანი", en: "Winery" } },
  { slug: "industrial-space", label: { ka: "ინდუსტრიული სივრცე", en: "Industrial space" } },
  { slug: "historic-building", label: { ka: "ისტორიული შენობა", en: "Historic building" } },
];

export const amenities: Term[] = [
  { slug: "natural-light", label: { ka: "ბუნებრივი განათება", en: "Natural light" } },
  { slug: "power-outlets", label: { ka: "როზეტები", en: "Power outlets" } },
  { slug: "makeup-area", label: { ka: "გრიმის კუთხე", en: "Makeup area" } },
  { slug: "changing-room", label: { ka: "გამოსაცვლელი ოთახი", en: "Changing room" } },
  { slug: "parking", label: { ka: "პარკინგი", en: "Parking" } },
  { slug: "elevator", label: { ka: "ლიფტი", en: "Elevator" } },
  { slug: "props", label: { ka: "რეკვიზიტი", en: "Props" } },
  { slug: "backdrops", label: { ka: "ფონები", en: "Backdrops" } },
  { slug: "studio-lights", label: { ka: "სტუდიური განათება", en: "Studio lighting" } },
  { slug: "wifi", label: { ka: "Wi-Fi", en: "Wi-Fi" } },
  { slug: "air-conditioning", label: { ka: "კონდიციონერი", en: "Air conditioning" } },
];

export const districts: Term[] = [
  { slug: "sololaki", label: { ka: "სოლოლაკი", en: "Sololaki" } },
  { slug: "old-town", label: { ka: "ძველი ქალაქი", en: "Old Town" } },
  { slug: "vera", label: { ka: "ვერა", en: "Vera" } },
  { slug: "vake", label: { ka: "ვაკე", en: "Vake" } },
  { slug: "mtatsminda", label: { ka: "მთაწმინდა", en: "Mtatsminda" } },
  { slug: "saburtalo", label: { ka: "საბურთალო", en: "Saburtalo" } },
  { slug: "chughureti", label: { ka: "ჩუღურეთი", en: "Chughureti" } },
  { slug: "avlabari", label: { ka: "ავლაბარი", en: "Avlabari" } },
];

/** Countries of the illustrative demo listings (their location filter, instead of Tbilisi districts). */
export const countries: Term[] = [
  { slug: "georgia", label: { ka: "საქართველო", en: "Georgia" } },
  { slug: "united-kingdom", label: { ka: "გაერთიანებული სამეფო", en: "United Kingdom" } },
  { slug: "france", label: { ka: "საფრანგეთი", en: "France" } },
  { slug: "spain", label: { ka: "ესპანეთი", en: "Spain" } },
  { slug: "united-states", label: { ka: "ამერიკის შეერთებული შტატები", en: "United States" } },
  { slug: "canada", label: { ka: "კანადა", en: "Canada" } },
];

const index = new Map<string, Term>(
  [...styles, ...spaceTypes, ...amenities, ...districts, ...countries].map((term) => [term.slug, term]),
);

export const term = (slug: string): Term | undefined => index.get(slug);
