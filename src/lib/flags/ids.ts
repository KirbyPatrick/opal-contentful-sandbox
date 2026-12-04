/**
 * Allow-lists and patterns for the GTI flag demo on /example. Shared by the proxy, the page, the track
 * route and the tests, so it must not import server-only modules. Every value that comes from a cookie,
 * header, query string, request body or Optimizely variable is checked against one of these before use.
 */

/** The visitor cookie. httpOnly, so browser code can never read or change it. */
export const VISITOR_COOKIE = "vid";
/** Request header the proxy uses to hand the visitor ID to the page. Any copy sent by a browser is removed. */
export const VISITOR_HEADER = "x-visitor-id";
/** 32 lowercase hex characters: a random UUID without dashes, made by the proxy. */
export const VISITOR_ID_PATTERN = /^[0-9a-f]{32}$/;
/** Contentful entry IDs (same rule as src/lib/contentful/config.ts). */
export const ENTRY_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export const isVisitorId = (value: unknown): value is string => typeof value === "string" && VISITOR_ID_PATTERN.test(value);
export const isEntryId = (value: unknown): value is string => typeof value === "string" && ENTRY_ID_PATTERN.test(value);

/** Logs and the diagnostics strip only ever show the first 8 characters of a visitor ID. */
export const shortVisitorId = (id: string) => id.slice(0, 8);

export const HERO_FLAG = "rise_home_promo";
export const HERO_RULE = "rise_home_promo_test";
export const HERO_VARIATIONS = ["percent_off", "deals"] as const;
export type HeroVariation = (typeof HERO_VARIATIONS)[number];

export const CTA_FLAG = "rise_cta";
export const CTA_RULE = "rise_cta_test";
export const CTA_VARIATIONS = ["reserve_now", "reserve_for_pickup"] as const;
export type CtaVariation = (typeof CTA_VARIATIONS)[number];

/** The string variable each variation carries: the Contentful entry that holds its copy. */
export const ENTRY_VARIABLE = "contentful_entry_id";

/** The only event /api/track accepts. */
export const TRACK_EVENTS = ["reservation_click"] as const;
export type TrackEvent = (typeof TRACK_EVENTS)[number];

export const isHeroVariation = (value: unknown): value is HeroVariation => HERO_VARIATIONS.includes(value as HeroVariation);
export const isCtaVariation = (value: unknown): value is CtaVariation => CTA_VARIATIONS.includes(value as CtaVariation);
export const isTrackEvent = (value: unknown): value is TrackEvent => TRACK_EVENTS.includes(value as TrackEvent);

/** Routes that get a visitor cookie, a per-visitor page and Cache-Control: private, no-store. */
export const VISITOR_ROUTE = /^\/(example|flicker-demo)\/?$/;
