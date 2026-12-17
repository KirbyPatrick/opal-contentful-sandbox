import type { CtaVariation, HeroVariation } from "./ids";

/** The earlier promo test (rise_home_promo) variations. Still published by the seed script. */
export type PromoVariation = "percent_off" | "deals";

/**
 * Built-in copy for the GTI flag demo. The page uses it whenever Contentful cannot be read or an entry is
 * missing, so it never goes blank. It matches what seed/brands/example.ts publishes to Contentful.
 */

export interface HeroCopy { badge: string; headline: string; subhead: string }
export interface Product { slug: string; name: string; category: string; size: string; price: string }
export interface InfoCard { slug: string; title: string; text: string }

/** Entry IDs in Contentful (sandbox environment, brand "example"). */
export const ENTRY_IDS = {
  heroDefault: "ex-he-home",
  heroPercentOff: "ex-he-promo-percent-off",
  heroDeals: "ex-he-promo-deals",
  heroLifestyle: "6ROAqcO5MvtRRTdZmnA8Iy",
  heroProduct: "4FH7qEn0lyhhKsXWUC2rZ0",
  ctaReserveNow: "ex-ct-reserve-now",
  ctaReserveForPickup: "ex-ct-reserve-for-pickup",
  menuGrid: "ex-cg-menu",
  infoGrid: "ex-cg-info",
} as const;

export const DEFAULT_HERO: HeroCopy = {
  badge: "Open daily",
  headline: "Your neighborhood dispensary, ready when you are",
  subhead: "Browse the menu, reserve online and pay when you pick up. 21+ with valid ID.",
};

export const PROMO_COPY: Record<PromoVariation, HeroCopy> = {
  percent_off: {
    badge: "20% off flower",
    headline: "Take 20% off all flower this week",
    subhead: "Reserve online and pick up in store. The discount is applied at the counter. 21+ with valid ID.",
  },
  deals: {
    badge: "Daily deals",
    headline: "Fresh deals every day of the week",
    subhead: "Mix and match specials on flower, vapes and edibles. Reserve online and pay at pickup. 21+ with valid ID.",
  },
};

/** Copy for the hero_banner test (lifestyle photo against product image). Matches the two entries in Contentful. */
export const HERO_COPY: Record<HeroVariation, HeroCopy> = {
  lifestyle: {
    badge: "Your neighborhood dispensary",
    headline: "Your neighbors already know us. Come say hi.",
    subhead: "Stop by a welcoming local shop where budtenders know your name and take time with your questions. Reserve online and pick up on your way home.",
  },
  product: {
    badge: "Browse today's menu",
    headline: "Flower, edibles, and pre-rolls, ready for pickup today",
    subhead: "See what's on the shelf right now with prices up front. Reserve your picks online and they'll be bagged and waiting when you arrive.",
  },
};

export const HERO_ENTRY: Record<HeroVariation, string> = { lifestyle: ENTRY_IDS.heroLifestyle, product: ENTRY_IDS.heroProduct };

export const CTA_COPY: Record<CtaVariation, string> = { reserve_now: "Reserve now", reserve_for_pickup: "Reserve for pickup" };
export const CTA_ENTRY: Record<CtaVariation, string> = { reserve_now: ENTRY_IDS.ctaReserveNow, reserve_for_pickup: ENTRY_IDS.ctaReserveForPickup };
export const DEFAULT_CTA = CTA_COPY.reserve_now;

export const MENU_HEADING = "Popular on the menu";
export const INFO_HEADING = "Before you visit";

export const PRODUCTS: Product[] = [
  { slug: "blue-ridge-haze", name: "Blue Ridge Haze", category: "Flower", size: "3.5 g", price: "$35" },
  { slug: "citrus-cloud", name: "Citrus Cloud", category: "Flower", size: "7 g", price: "$60" },
  { slug: "golden-pine-cart", name: "Golden Pine Cartridge", category: "Vapes", size: "0.5 g", price: "$40" },
  { slug: "mango-sunset-pod", name: "Mango Sunset Pod", category: "Vapes", size: "1 g", price: "$55" },
  { slug: "wild-cherry-gummies", name: "Wild Cherry Gummies", category: "Edibles", size: "20 pack", price: "$28" },
  { slug: "midnight-mints", name: "Midnight Mints", category: "Edibles", size: "10 pack", price: "$22" },
  { slug: "classic-pre-roll", name: "Classic Pre-Roll", category: "Pre-rolls", size: "1 g", price: "$12" },
  { slug: "party-pack-pre-rolls", name: "Party Pack Pre-Rolls", category: "Pre-rolls", size: "5 x 0.5 g", price: "$30" },
];

export const INFO_CARDS: InfoCard[] = [
  { slug: "hours", title: "Hours", text: "Open every day from 9 AM to 9 PM. Holiday hours may vary by store." },
  { slug: "pickup", title: "Pickup options", text: "Pick up at the express counter inside, or curbside at select stores. We hold reservations until close the next day." },
  { slug: "id", title: "ID required (21+)", text: "Everyone must be 21 or older. Bring a valid government-issued photo ID to every visit." },
  { slug: "payment", title: "Payment at pickup", text: "There is no online checkout. Pay in store with cash or debit when you pick up your order." },
];

export const CATEGORIES = [
  { slug: "flower", label: "Flower" },
  { slug: "vapes", label: "Vapes" },
  { slug: "edibles", label: "Edibles" },
  { slug: "pre-rolls", label: "Pre-rolls" },
] as const;

export const STORES = [
  { slug: "riverside", name: "Juniper Row Riverside", address: "410 Riverside Ave, Riverton", hours: "9 AM to 9 PM" },
  { slug: "old-town", name: "Juniper Row Old Town", address: "88 Commerce St, Riverton", hours: "9 AM to 10 PM" },
  { slug: "northgate", name: "Juniper Row Northgate", address: "2150 Northgate Blvd, Lakeview", hours: "10 AM to 8 PM" },
] as const;

/** Product item text in Contentful is "Category | size". */
export function parseProductText(text: string): { category: string; size: string } {
  const [category = "", size = ""] = text.split("|").map((part) => part.trim());
  return { category, size };
}

export const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
