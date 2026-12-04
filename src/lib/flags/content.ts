import "server-only";
import { createClient, type ContentfulClientApi } from "contentful";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { CONTENTFUL_ID_PATTERN } from "@/lib/contentful/config";
import { describeError } from "@/lib/contentful/errors";
import { assertSafeEnvironmentId } from "@/lib/contentful/guard";
import { brandTag, CACHE_TAG_ALL, EXAMPLE_BRAND_SLUG } from "@/lib/site/contentful";
import {
  ENTRY_IDS, INFO_CARDS, INFO_HEADING, MENU_HEADING, parseProductText, PRODUCTS, slugify,
  type HeroCopy, type InfoCard, type Product,
} from "./defaults";
import { isEntryId } from "./ids";

/**
 * Loads the GTI flag demo's copy from Contentful's Delivery API (published content only, read-only token),
 * by the entry IDs the Optimizely decisions name. One request per combination, cached for 30 seconds and
 * tagged so the existing revalidation webhook refreshes it too. Anything missing or invalid falls back to
 * the built-in copy in defaults.ts, so the page never goes blank.
 */

type Source = "contentful" | "fallback";

export interface PageContent {
  hero: HeroCopy & { entryId: string; source: Source };
  cta: { label: string; entryId: string; source: Source };
  menuHeading: string;
  products: Product[];
  productsSource: Source;
  infoHeading: string;
  info: InfoCard[];
  infoSource: Source;
  /** Entry IDs that were actually read from Contentful, for the diagnostics strip. */
  loadedIds: string[];
}

interface RawEntry { sys: { id: string; contentType: { sys: { id: string } } }; fields: Record<string, unknown> }
type Entries = Record<string, { type: string; fields: Record<string, unknown> }>;

const deliverySchema = z.object({
  CONTENTFUL_SPACE_ID: z.string().regex(CONTENTFUL_ID_PATTERN),
  CONTENTFUL_ENVIRONMENT_ID: z.string().regex(CONTENTFUL_ID_PATTERN),
  CONTENTFUL_DELIVERY_TOKEN: z.string().min(20).regex(/^\S+$/),
});

let client: ContentfulClientApi<"WITHOUT_LINK_RESOLUTION"> | null | undefined;

function deliveryClient() {
  if (client !== undefined) return client;
  const config = deliverySchema.safeParse(process.env);
  if (!config.success) {
    console.warn("[gti-demo] Contentful delivery settings missing; using built-in copy.");
    client = null;
    return client;
  }
  assertSafeEnvironmentId(config.data.CONTENTFUL_ENVIRONMENT_ID);
  client = createClient({
    space: config.data.CONTENTFUL_SPACE_ID,
    environment: config.data.CONTENTFUL_ENVIRONMENT_ID,
    accessToken: config.data.CONTENTFUL_DELIVERY_TOKEN,
    host: "cdn.contentful.com",
    timeout: 5_000,
    retryLimit: 1,
  }).withoutLinkResolution;
  return client;
}

const fetchEntries = unstable_cache(
  async (ids: string[]): Promise<Entries | null> => {
    const api = deliveryClient();
    if (!api) return null;
    const response = await api.getEntries({ "sys.id[in]": ids, include: 1, limit: 100, locale: "en-US" });
    const raw = [...response.items, ...(response.includes?.Entry ?? [])] as unknown as RawEntry[];
    return Object.fromEntries(raw.map((e) => [e.sys.id, { type: e.sys.contentType.sys.id, fields: e.fields }]));
  },
  ["gti-flag-demo-entries"],
  { revalidate: 30, tags: [CACHE_TAG_ALL, brandTag(EXAMPLE_BRAND_SLUG)] },
);

const str = (value: unknown, max: number): string | undefined =>
  typeof value === "string" && value.trim() && value.length <= max ? value.trim() : undefined;

function linkedIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((link) => (link as { sys?: { id?: unknown } })?.sys?.id).filter(isEntryId);
}

export async function loadPageContent(heroEntryId: string, ctaEntryId: string, fallbackHero: HeroCopy, fallbackCta: string): Promise<PageContent> {
  const ids = [heroEntryId, ctaEntryId, ENTRY_IDS.menuGrid, ENTRY_IDS.infoGrid].filter(isEntryId);
  let entries: Entries = {};
  try {
    entries = (await fetchEntries(ids)) ?? {};
  } catch (error) {
    console.warn(`[gti-demo] Contentful read failed; using built-in copy. ${describeError(error)}`);
  }
  const loaded = new Set<string>();
  const get = (id: string, type: string) => {
    const entry = entries[id];
    if (entry?.type !== type) return undefined;
    loaded.add(id);
    return entry.fields;
  };

  const heroFields = get(heroEntryId, "hero");
  const headline = str(heroFields?.headline, 70);
  const hero = headline
    ? {
        badge: str(heroFields?.eyebrow, 40) ?? fallbackHero.badge,
        headline,
        subhead: str(heroFields?.subheadline, 160) ?? fallbackHero.subhead,
        entryId: heroEntryId,
        source: "contentful" as const,
      }
    : { ...fallbackHero, entryId: heroEntryId, source: "fallback" as const };

  const label = str(get(ctaEntryId, "cta")?.label, 24);
  const cta = label
    ? { label, entryId: ctaEntryId, source: "contentful" as const }
    : { label: fallbackCta, entryId: ctaEntryId, source: "fallback" as const };

  const menu = get(ENTRY_IDS.menuGrid, "cardGrid");
  const products = linkedIds(menu?.items).flatMap((id): Product[] => {
    const fields = get(id, "item");
    const name = str(fields?.title, 90);
    const price = str(fields?.value, 16);
    if (!name || !price) return [];
    const { category, size } = parseProductText(str(fields?.text, 200) ?? "");
    return [{ slug: slugify(name), name, category, size, price }];
  });

  const infoGrid = get(ENTRY_IDS.infoGrid, "cardGrid");
  const info = linkedIds(infoGrid?.items).flatMap((id): InfoCard[] => {
    const fields = get(id, "item");
    const title = str(fields?.title, 90);
    const text = str(fields?.text, 600);
    return title && text ? [{ slug: slugify(title), title, text }] : [];
  });

  return {
    hero,
    cta,
    menuHeading: str(menu?.heading, 70) ?? MENU_HEADING,
    products: products.length ? products : PRODUCTS,
    productsSource: products.length ? "contentful" : "fallback",
    infoHeading: str(infoGrid?.heading, 70) ?? INFO_HEADING,
    info: info.length ? info : INFO_CARDS,
    infoSource: info.length ? "contentful" : "fallback",
    loadedIds: [...loaded],
  };
}
