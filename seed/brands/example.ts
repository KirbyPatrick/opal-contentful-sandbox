import { assetLink, defineBrand } from "../lib/builders";
import {
  CTA_COPY, DEFAULT_HERO, PROMO_COPY, INFO_CARDS, INFO_HEADING, MENU_HEADING, PRODUCTS,
} from "../../src/lib/flags/defaults";

const s = defineBrand("example", "ex");

/**
 * Example: a sandbox brand with one page, rendered at /example by src/app/example.
 * It currently holds the GTI flag demo: Juniper Row, an invented dispensary. Optimizely Feature
 * Experimentation picks a hero and a reserve button text on the server; each variation's
 * contentful_entry_id variable names one of the entries below. The copy is shared with the page's built-in
 * fallback (src/lib/flags/defaults.ts), so the page reads the same whether or not Contentful answers.
 *
 * Entries the Optimizely variables point at:
 * - rise_home_promo: percent_off -> ex-he-promo-percent-off, deals -> ex-he-promo-deals
 * - rise_cta: reserve_now -> ex-ct-reserve-now, reserve_for_pickup -> ex-ct-reserve-for-pickup
 * ex-he-home is the hero shown when the flag is off.
 *
 * Conventions the layout reads:
 * - Hero: eyebrow is the badge, headline is the H1, subheadline is the line under it.
 * - Product items: title is the name, text is "Category | size", value is the price.
 * - Info items: title and text.
 */

const SITE = "https://opal-contentful-sandbox.vercel.app";

// ---------- Reserve button variants (test 2) ----------
const reserveNow = s.cta("reserve-now", {
  internalName: "Example - Reserve button - Reserve now (rise_cta: reserve_now)",
  label: CTA_COPY.reserve_now, goalType: "add_to_cart", destinationUrl: `${SITE}/example#menu`, style: "primary",
});
s.cta("reserve-for-pickup", {
  internalName: "Example - Reserve button - Reserve for pickup (rise_cta: reserve_for_pickup)",
  label: CTA_COPY.reserve_for_pickup, goalType: "add_to_cart", destinationUrl: `${SITE}/example#menu`, style: "primary",
});

// ---------- Hero variants (test 1) ----------
const hero = s.hero("home", {
  internalName: "Example - Home - Hero (default, flag off)",
  eyebrow: DEFAULT_HERO.badge, headline: DEFAULT_HERO.headline, subheadline: DEFAULT_HERO.subhead, layout: "text_only",
});
s.hero("promo-percent-off", {
  internalName: "Example - Home - Hero (rise_home_promo: percent_off)",
  eyebrow: PROMO_COPY.percent_off.badge, headline: PROMO_COPY.percent_off.headline, subheadline: PROMO_COPY.percent_off.subhead, layout: "text_only",
});
s.hero("promo-deals", {
  internalName: "Example - Home - Hero (rise_home_promo: deals)",
  eyebrow: PROMO_COPY.deals.badge, headline: PROMO_COPY.deals.headline, subheadline: PROMO_COPY.deals.subhead, layout: "text_only",
});

// ---------- Menu ----------
const menu = s.cardGrid("menu", {
  internalName: "Example - Home - Menu", heading: MENU_HEADING, source: "manual", layout: "products", columns: 4,
  items: PRODUCTS.map((p) => s.item(`menu-${p.slug}`, { title: p.name, text: `${p.category} | ${p.size}`, value: p.price })),
});

// ---------- Info cards ----------
const info = s.cardGrid("info", {
  internalName: "Example - Home - Before you visit", heading: INFO_HEADING, source: "manual", layout: "cards", columns: 4,
  items: INFO_CARDS.map((c) => s.item(`info-${c.slug}`, { title: c.title, text: c.text })),
});

// ---------- Page and brand ----------
const home = s.page("home", {
  title: "Dispensary menu and pickup", slug: "home", pageType: "home", funnelStep: 0, hero, primaryCta: reserveNow,
  sections: [menu, info],
  seoTitle: "Juniper Row | Dispensary menu and pickup",
  seoDescription: "Browse the menu, reserve online and pay at pickup. 21+ with valid ID.",
});

s.brand({
  name: "Juniper Row",
  slug: "example",
  vertical: "apparel_retail",
  shortDescription: "Sandbox page for prospect demos. Currently the GTI flag demo: an invented dispensary with server-side tests.",
  // A logo is required, but the Example page draws its own header, so it borrows an existing one.
  logo: assetLink("logo-ledgerwood-bank"),
  colorBrand: "#1F4D3A", colorButton: "#1F4D3A", colorButtonText: "#FFFFFF", colorAccent: "#E8A33D",
  colorBackground: "#FFFFFF", colorSurface: "#F3F6F1", colorText: "#1D2421", colorMuted: "#56645C",
  fontHeading: "DM Sans", fontBody: "DM Sans", buttonRadius: 999, buttonTextCase: "normal",
  voiceDescription: "Friendly, plain and welcoming. Speaks to adults 21 and older shopping their local dispensary, with short sentences about the menu, deals and easy pickup.",
  voiceDos: [
    "Keep sentences short and plain",
    "Mention reserving online and paying at pickup",
    "Remind readers that ID is required (21+)",
  ],
  voiceDonts: [
    "No health or medical claims",
    "No em dashes",
    "No slang or hype",
  ],
  address: "410 Riverside Ave\nRiverton, NV 89500",
  phone: "(775) 555-0142",
  legalDisclaimer: "Fictional company. Sample content for illustration only. This sandbox page is a demo of server-side experimentation and is not a real dispensary.",
  homePage: home,
});

export default s.entries;
