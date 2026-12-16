import type { Block, Document, Inline, Text } from "@contentful/rich-text-types";
import type { Metadata } from "next";
import { DraftBanner } from "@/components/site/chrome";
import { Img } from "@/components/site/primitives";
import { PATIO_BRAND_SLUG } from "@/lib/site/contentful";
import { text, type BrandGraph } from "@/lib/site/graph";
import { heroDesign, heroDesignCss, quoteLabel, type HeroDesign } from "@/lib/site/hero-design";
import { isPreview, loadBrandIn, nonce, previewRequested } from "@/lib/site/load";
import type { SiteEntry } from "@/lib/site/types";

export const metadata: Metadata = {
  title: "Sunrooms, Three Season Rooms, Solariums, Screen Rooms | Patio Enclosures",
  robots: { index: false, follow: false },
};

const SITE = "https://www.patioenclosures.com";
const PHONE = "800-230-8301";
/** The corporate line in the footer. The brand entry's phone field must hold a fictional number, so it lives here. */
const FOOTER_PHONE = "888-468-0700";
/** State contractor licenses, as listed in the prospect's footer. */
const LICENSES = "AL #40237; AZ #ROC 344176; AR #0452570326; CT HIC.0631661; DE #2011604370; DC #420214000016; FL #CBC1267793; GA #GCCO006870; ID #RCE-65654; IN #GL110049; IA #C149528; KS, Johnson Cty. #2025-0011734; LA #890597; MHIC #132308; MA Reg. #168562; MI #272000011; MO, Kansas City #CLCL10049092-01-2022MN #BC781015; MS #26284-MC; MT #280511; NE #23137-25; NV, Sunrise Builders, LLC, General Contractor B-2 #0080579; NJ #13VH06165800; NM #418574; NY, Rockland Cty. #H-20019; NY, Suffolk Cty. #HI-69655; NC #71281; OH, Columbus #HIC03284; OH, Toledo HRC-21-00005; OR #234836; PA #076686; RI #GC-16788; SC #G123011; TN #75071; TX, San Antonio #LIC-RBC-LIC23-17200851; UT #12271411-5501; VA #2705157137; WA Reg. CC GREATDI799DJ, UBI# 604678743; WV051266; WI #D012000102-DC";
/** The prospect's own images (assets/prospects/patio-enclosures), uploaded as Contentful assets. */
const SUN_ICON = "img-patio-enclosures-sun";
const GDI_TAG = "img-patio-enclosures-gdi-tag";
/** The Celebrating 60 Years seal, cut out of the hero photo, for a hero whose badge position is Top right. */
const BADGE = "img-patio-enclosures-badge";
/**
 * The sticky bar's CTA ("Schedule Now"). It is the hero's CTA in the standard design; a Quote-first hero has
 * its own quote button CTA, and the sticky bar keeps this one, as on the source page.
 */
const SCHEDULE_CTA = "pe-ct-schedule";

/**
 * The Patio Enclosures page: patioenclosures.com's home page recreated for sales demos. Its copy and images
 * live in the patio-enclosures brand (seed/brands/patio-enclosures.ts, entry IDs pe-...) so Opal can edit
 * them; this file only draws the layout. With no content in Contentful, the page stays blank. It is
 * separate from /example and /placeholder and shares no entries with them.
 *
 * Elements an experiment is likely to change carry
 * stable IDs: #hero-banner, #hero-headline, #hero-subhead, #hero-cta (the sticky bar's Schedule Now button),
 * #sticky-cta-bar, #offers-cta, #phone-cta, #zip-locator, #product-grid, #product-<name> for each card,
 * #get-started, #our-products and #chat-button. The Quote-first hero design (a draft hero's designLayout field)
 * adds #hero-subheadline, #hero-proof-points and #hero-quote-cta.
 *
 * ?preview=true shows drafts (for Contentful Live Preview); see previewRequested in src/lib/site/load.ts.
 */
export default async function PatioEnclosuresPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [preview, draftCookie, scriptNonce] = await Promise.all([previewRequested(searchParams), isPreview(), nonce()]);
  const g = await loadBrandIn(PATIO_BRAND_SLUG, preview);
  const page = g?.homePage;
  if (!g || !page) {
    return (
      <main id="main" className="pe-page-empty">
        <h1 className="sr-only">Patio Enclosures</h1>
      </main>
    );
  }
  const hero = g.entry(page.fields.hero);
  const sections = g.entries(page.fields.sections);
  const schedule = g.entry({ sys: { id: SCHEDULE_CTA } }) ?? g.entry(hero?.fields.cta);

  return (
    <div className="pe">
      {draftCookie && <DraftBanner />}
      <Header g={g} offers={g.entry(page.fields.primaryCta)} />
      <main id="main">
        <Hero g={g} hero={hero} styleNonce={scriptNonce} />
        {sections.map((entry) => <Section key={entry.id} g={g} entry={entry} />)}
      </main>
      <Footer g={g} />
      <StickyBar cta={schedule} />
    </div>
  );
}

// ---------- Header ----------

const UTILITY: { label: string; links: [string, string][] }[] = [
  { label: "Photo Gallery", links: [["View All Photo Galleries", "/photo-gallery.aspx"], ["Three Season Room Photos", "/three-season-rooms-pictures.aspx"], ["Four Season Room Photos", "/four-season-rooms-pictures.aspx"], ["Screen Room Photos", "/screen-room-pictures.aspx"], ["Patio & Porch Conversion Photos", "/patio-and-porch-conversions-before-and-after.aspx"], ["Porch Enclosure Photos", "/porch-enclosure-pictures.aspx"], ["Interior Sunroom Photos", "/interior-sunroom-pictures.aspx"], ["Exterior Sunroom Photos", "/exterior-sunroom-pictures.aspx"], ["Before & After Sunroom Photos", "/home-additions-before-and-after.aspx"], ["Our Favorite Sunroom Photos", "/our-favorite-sunroom-photos.aspx"], ["Porch & Patio Cover Photos", "/porch-patio-covers-pictures.aspx"]] },
  { label: "Get Inspired", links: [["Photo Gallery", "/photo-gallery.aspx"], ["Video Gallery", "/sunroom-video-gallery.aspx"], ["Customer Sunroom Additions", "/customer-sunroom-additions.aspx"], ["Create Your Perfect Room", "/creating-the-perfect-sunroom.aspx"], ["Sunroom Catalog", "/sunroom-catalog.aspx"], ["Sunroom Design Tips Blog", "/sunroom-design-tips-blog.aspx"], ["E-newsletter Signup", "/enewsletter-signup.aspx"]] },
  { label: "Plan Your Sunroom", links: [["Our Sunroom Collection", "/sunrooms.aspx"], ["Sunroom Types & Options", "/sunroom-types-options.aspx"], ["Sunroom Comparison Chart", "/sunroom-comparison-chart.aspx"], ["Sunroom Visualizer", "/patio-enclosures-sunroom-designer.aspx"], ["Sunroom Buying Resource Center", "/sunroom-buying-resource-center.aspx"], ["Sunroom Planning Tips", "/planning-sunroom-addition.aspx"], ["Specials & Financing", "/special-offers-and-financing.aspx"], ["Frequently Asked Questions", "/sunroom-frequently-asked-questions.aspx"], ["What to Expect: Our Process", "/patio-enclosures-process.aspx"], ["Sunroom Construction Guide", "/sunroom-construction-guide.aspx"], ["Glossary & Terms", "/sunroom-glossary-terms.aspx"]] },
  { label: "Why Choose Us", links: [["Customer Reviews", "/satisfied-customers.aspx"], ["What Makes Us Different", "/patio-enclosures-difference.aspx"], ["What's New", "/whats-new.aspx"], ["Specials & Financing", "/special-offers-and-financing.aspx"], ["Certifications & Associations", "/certifications-associations.aspx"], ["Our Story", "/about-patio-enclosures.aspx"], ["About Great Day Improvements", "/about-great-day-improvements.aspx"]] },
  { label: "Specials & Financing", links: [] },
  { label: "Support", links: [["Schedule In-Home Estimate", "/schedule-design-consultation.aspx"], ["Find Your Location", "/design-center-locator.aspx"], ["Request A Catalog", "/sunroom-catalog.aspx"], ["General Contact Form", "/general-contact-form.aspx"], ["Request Service Form", "/customer-service-form.aspx"], ["Order Replacement Parts", "/sunroom-replacement-parts.aspx"], ["Project Financing", "/special-offers-and-financing.aspx"], ["Submit A Review", "/submit-a-review.aspx"], ["Refer A Friend", "/refer-a-friend.aspx"], ["Careers", "/patio-enclosures-careers.aspx"]] },
];

const MAIN_NAV: [string, string][] = [
  ["Sunrooms", "/sunrooms.aspx"], ["Three Season Rooms", "/three-season-rooms.aspx"], ["Four Season Rooms", "/four-season-rooms.aspx"],
  ["Screen Rooms", "/screen-rooms.aspx"], ["Enclosed Porches", "/porch-enclosures.aspx"], ["Porch & Patio Covers", "/porch-patio-covers.aspx"],
  ["Windows & Doors", "/replacement-windows-doors.aspx"],
];

function Header({ g, offers }: { g: BrandGraph; offers?: SiteEntry }) {
  const offersLabel = (text(offers, "label") ?? "View Offers").split(/\s+/);
  return (
    <header className="pe-header" id="pe-header">
      <div className="pe-header-top pe-wrap">
        <a className="pe-mobile-call" href={`tel:${PHONE.replace(/\D/g, "")}`}>
          <span className="pe-round"><PhoneIcon /></span>
          <small>In-Home Estimates<br />Call Today</small>
        </a>
        <a className="pe-logo" href={SITE} aria-label="Patio Enclosures home">
          <Img asset={g.asset(g.brand.fields.logo)} sizes="170px" priority />
        </a>
        <div className="pe-contact">
          <p className="pe-hours"><strong>Reps available:</strong> Mon-Thurs 8:00am-9:30pm<br />Fri 8:00am-8:00pm &nbsp;|&nbsp; Sat-Sun 8:30am-5:30pm EST</p>
          <a id="phone-cta" className="pe-phone" href={`tel:${PHONE.replace(/\D/g, "")}`}>{PHONE}</a>
        </div>
        <a id="offers-cta" className="pe-offers" href={safeUrl(text(offers, "destinationUrl"), "/special-offers-and-financing.aspx")}>
          <ScissorsIcon />
          <span><span>{offersLabel[0]} <ChevronRight /></span><span>{offersLabel.slice(1).join(" ")}</span></span>
        </a>
        <Locator className="pe-locator-desktop" />
        <details className="pe-menu">
          <summary aria-label="Menu"><span className="pe-round"><MenuIcon /></span><small>MENU</small></summary>
          <nav className="pe-menu-panel" aria-label="Menu">
            {MAIN_NAV.map(([label, path]) => <a key={label} href={`${SITE}${path}`}>{label}</a>)}
            {UTILITY.map((group) => <a key={group.label} className="pe-menu-minor" href={`${SITE}${group.links[0]?.[1] ?? "/special-offers-and-financing.aspx"}`}>{group.label}</a>)}
          </nav>
        </details>
      </div>
      <nav className="pe-utility" aria-label="Site sections">
        <ul>
          {UTILITY.map((group) => (
            <li key={group.label}>
              <a href={`${SITE}${group.links[0]?.[1] ?? "/special-offers-and-financing.aspx"}`}>{group.label}{group.links.length > 0 && <ChevronDown />}</a>
              {group.links.length > 0 && (
                <div className="pe-dropdown">
                  <a className="pe-dropdown-cta" href={`${SITE}/schedule-design-consultation.aspx`}><strong>Free Design Consultation</strong><span>Schedule your in-home estimate <ChevronRight /></span></a>
                  <ul>{group.links.map(([label, path]) => <li key={label}><a href={`${SITE}${path}`}>{label}</a></li>)}</ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <nav className="pe-mainnav" aria-label="Products">
        <ul>{MAIN_NAV.map(([label, path]) => <li key={label}><a href={`${SITE}${path}`}>{label}</a></li>)}</ul>
      </nav>
      <div className="pe-locator-bar"><Locator /></div>
    </header>
  );
}

function Locator({ className }: { className?: string }) {
  return (
    <form id={className ? "zip-locator" : undefined} className={`pe-locator ${className ?? ""}`} method="get" role="search">
      {/* The site's CSP keeps form posts on this site, so the demo locator submits back to this page. */}
      <label htmlFor={className ? "pe-zip" : "pe-zip-mobile"}>Find Your Location</label>
      <span className="pe-locator-field">
        <input id={className ? "pe-zip" : "pe-zip-mobile"} name="zip" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} placeholder="5-Digit Zip Code" autoComplete="postal-code" />
        <button type="submit" aria-label="Find locations"><ChevronRight /></button>
      </span>
    </form>
  );
}

// ---------- Hero ----------

function Hero({ g, hero, styleNonce }: { g: BrandGraph; hero?: SiteEntry; styleNonce?: string }) {
  const design = heroDesign(hero);
  if (design.layout === "quote-first") return <QuoteFirstHero g={g} hero={hero} design={design} styleNonce={styleNonce} />;
  return (
    <>
      <section id="hero-banner" className="pe-hero">
        <div className="pe-hero-media">
          <Img asset={g.asset(hero?.fields.image)} sizes="100vw" priority />
          {design.badge === "top-right" && <Badge g={g} />}
        </div>
        <div className="pe-hero-band">
          <h1 id="hero-headline">{text(hero, "headline")}</h1>
          <a className="pe-scroll" href="#hero-scroll" aria-label="Scroll to the sunroom collection"><ChevronDown /></a>
        </div>
      </section>
    </>
  );
}

/**
 * The Quote-first hero (the hero's designLayout field): a full-width photo with a color gradient on the left,
 * left-aligned headline, subheadline, proof points with check marks, one large quote button, and the seal in
 * the top-right corner. No title band; the intro paragraph follows directly.
 */
function QuoteFirstHero({ g, hero, design, styleNonce }: { g: BrandGraph; hero?: SiteEntry; design: HeroDesign; styleNonce?: string }) {
  const cta = g.entry(hero?.fields.cta);
  const css = heroDesignCss("#hero-banner", design);
  return (
    <section id="hero-banner" className="pe-qf">
      {css && <style nonce={styleNonce}>{css}</style>}
      <div className="pe-qf-media" aria-hidden="true"><Img asset={g.asset(hero?.fields.image)} sizes="100vw" priority decorative /></div>
      <div className="pe-qf-inner">
        <div className="pe-qf-copy">
          <h1 id="hero-headline">{text(hero, "headline")}</h1>
          {text(hero, "subheadline") && <p id="hero-subheadline" className="pe-qf-sub">{text(hero, "subheadline")}</p>}
          {design.proofPoints.length > 0 && (
            <ul id="hero-proof-points" className="pe-qf-proof">
              {design.proofPoints.map((point) => <li key={point}><CheckMark />{point}</li>)}
            </ul>
          )}
          {cta && <a id="hero-quote-cta" className="pe-qf-btn" href={safeUrl(text(cta, "destinationUrl"), "/schedule-design-consultation.aspx")}>{quoteLabel(text(cta, "label"), "Get a Free Quote")}</a>}
        </div>
      </div>
      {design.badge === "top-right" && <Badge g={g} />}
    </section>
  );
}

function CheckMark() {
  return <svg className="pe-qf-check" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3.5 10.5l4.2 4.2L16.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** The Celebrating 60 Years seal in the hero's top-right corner. In the Standard hero it is already part of the photo. */
function Badge({ g }: { g: BrandGraph }) {
  const asset = g.asset({ sys: { id: BADGE } });
  return asset ? <span id="hero-badge" className="pe-badge pe-badge-tr"><Img asset={asset} sizes="160px" /></span> : null;
}

// ---------- Sections ----------

function Section({ g, entry }: { g: BrandGraph; entry: SiteEntry }) {
  switch (entry.id) {
    case "pe-rt-intro": return <Intro entry={entry} />;
    case "pe-cg-products": return <Products g={g} entry={entry} />;
    case "pe-rt-get-started": return <GetStarted g={g} entry={entry} />;
    case "pe-rt-our-products": return <OurProducts entry={entry} />;
  }
  return null;
}

/** The paragraph under the hero, which the scroll button jumps to. */
function Intro({ entry }: { entry: SiteEntry }) {
  const paragraph = blocksOf(entry.fields.body).map((node) => plainText(node).trim()).filter(Boolean).join(" ");
  return <div className="pe-intro" id="hero-scroll"><p id="hero-subhead">{paragraph}</p></div>;
}

/** Photo gallery and product page for each card, by card title. */
const PRODUCT_LINKS: Record<string, [string, string]> = {
  "Sunrooms": ["/photo-gallery.aspx", "/sunrooms.aspx"],
  "Three Season Rooms": ["/three-season-rooms-pictures.aspx", "/three-season-rooms.aspx"],
  "Four Season Rooms": ["/four-season-rooms-pictures.aspx", "/four-season-rooms.aspx"],
  "Screen Rooms": ["/screen-room-pictures.aspx", "/screen-rooms.aspx"],
  "Enclosed Porches": ["/porch-enclosure-pictures.aspx", "/porch-enclosures.aspx"],
  "Porch & Patio Covers": ["/porch-patio-covers-pictures.aspx", "/porch-patio-covers.aspx"],
  "Sunroom Kits": ["/sunroom-kits-pictures.aspx", "/sunroom-kits.aspx"],
  "Windows & Doors": ["/replacement-windows-doors-pictures.aspx", "/replacement-windows-doors.aspx"],
};

function Products({ g, entry }: { g: BrandGraph; entry: SiteEntry }) {
  const items = g.entries(entry.fields.items);
  return (
    <section id="product-grid" className="pe-products" aria-label={text(entry, "heading") ?? "Our sunroom collection"}>
      <ul className="pe-wrap pe-product-list">
        {items.map((item) => {
          const title = text(item, "title") ?? "";
          const [photos, learn] = PRODUCT_LINKS[title] ?? ["/photo-gallery.aspx", "/sunrooms.aspx"];
          return (
            <li key={item.id} id={`product-${slug(title)}`} className="pe-card">
              <h3><a href={`${SITE}${learn}`}>{title}</a></h3>
              <a className="pe-card-photo" href={`${SITE}${photos}`} tabIndex={-1} aria-hidden="true"><Img asset={g.asset(item.fields.image)} sizes="(min-width: 1000px) 303px, (min-width: 600px) 45vw, 50vw" decorative /></a>
              <nav className="pe-card-links" aria-label={title}>
                <a href={`${SITE}${photos}`}><CameraIcon />View Photos</a>
                <a href={`${SITE}${learn}`}><BookIcon />Learn More</a>
              </nav>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function GetStarted({ g, entry }: { g: BrandGraph; entry: SiteEntry }) {
  const columns = columnsOf(entry.fields.body);
  return (
    <section id="get-started" className="pe-get-started">
      <div className="pe-wrap">
        <h2 className="pe-start-title"><Img asset={g.asset({ sys: { id: SUN_ICON } })} sizes="72px" decorative /><span>{text(entry, "heading")}</span></h2>
        <div className="pe-start-grid">
          {columns.map((column) => (
            <div key={column.title} className="pe-start-col">
              <h3>{column.title}</h3>
              <ul>{column.links.map((l) => <li key={l.label + l.href}><a href={safeUrl(l.href)}>{l.label}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function OurProducts({ entry }: { entry: SiteEntry }) {
  const [main = [], more = []] = linkLists(entry.fields.body);
  return (
    <section id="our-products" className="pe-our-products">
      <h2>{text(entry, "heading")}</h2>
      <ul className="pe-products-main">{main.map((l) => <li key={l.label}><a href={safeUrl(l.href)}>{l.label}</a></li>)}</ul>
      <ul className="pe-products-more">{more.map((l) => <li key={l.label}><a href={safeUrl(l.href)}>{l.label}</a></li>)}</ul>
    </section>
  );
}

// ---------- Footer and sticky bar ----------

const SOCIAL = [
  ["YouTube", "https://www.youtube.com/user/PatioEnclosures"], ["Pinterest", "https://www.pinterest.com/PatioEnclosures/"],
  ["Facebook", "https://www.facebook.com/patioenclosures"], ["Instagram", "https://www.instagram.com/patio_enclosures/"],
] as const;

function Footer({ g }: { g: BrandGraph }) {
  const brand = g.brand;
  const address = (text(brand, "address") ?? "").split("\n").join(", ");
  return (
    <footer className="pe-footer">
      <div className="pe-social">{SOCIAL.map(([name, href]) => <a key={name} href={href} aria-label={name}><SocialIcon name={name} /></a>)}</div>
      <p>&copy; 2026 Patio Enclosures by Great Day Improvements</p>
      <p className="pe-footer-links"><a href={`${SITE}/terms-of-use.aspx`}>Terms of Use</a><span>|</span><a href={`${SITE}/privacy-policy.aspx`}>Privacy Policy</a></p>
      <p className="pe-footer-links"><a href={`${SITE}/enewsletter-signup.aspx`}>E-newsletter Signup</a><span>|</span><a href={`${SITE}/sitemap.aspx`}>Site Map</a><span>|</span><a href={`${SITE}/patio-enclosures-careers.aspx`}>Careers</a></p>
      <p className="pe-address">{address}<br />Phone: <span>{FOOTER_PHONE}</span></p>
      <p className="pe-licenses">{LICENSES}</p>
      <a className="pe-gdi" href="https://www.greatdayimprovements.com"><Img asset={g.asset({ sys: { id: GDI_TAG } })} sizes="200px" /></a>
      {text(brand, "legalDisclaimer") && <p className="pe-demo-note">{text(brand, "legalDisclaimer")}</p>}
    </footer>
  );
}

function StickyBar({ cta }: { cta?: SiteEntry }) {
  const body = text(cta, "body") ?? `Call: ${PHONE}`;
  const phone = body.match(/[\d-]{12}/)?.[0];
  // The button draws its own chevron, so a label that already ends in one (a Quote-first CTA) drops it here.
  const label = (text(cta, "label") ?? "Schedule Now").replace(/\s*[›>]\s*$/, "");
  return (
    <div id="sticky-cta-bar" className="pe-sticky">
      <a id="chat-button" className="pe-chat" href={`${SITE}/general-contact-form.aspx`}><ChatIcon /><span>Chat</span></a>
      <div className="pe-sticky-inner">
        <p>
          <span>{text(cta, "heading") ?? "In-Home Estimates"}</span>
          <span>{phone ? <>{body.slice(0, body.indexOf(phone))}<a href={`tel:${phone.replace(/\D/g, "")}`}>{phone}</a>{body.slice(body.indexOf(phone) + phone.length)}</> : body}</span>
        </p>
        <a id="hero-cta" className={label.length > 14 ? "pe-schedule pe-schedule-long" : "pe-schedule"} href={safeUrl(text(cta, "destinationUrl"), "/schedule-design-consultation.aspx")}>{label}<ChevronRight /></a>
      </div>
    </div>
  );
}

// ---------- Icons ----------

function ChevronRight() {
  return <svg className="pe-chev-r" viewBox="0 0 10 16" width="10" height="16" aria-hidden="true"><path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function ChevronDown() {
  return <svg className="pe-chev-d" viewBox="0 0 16 10" width="10" height="7" aria-hidden="true"><path d="M2 2l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function PhoneIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" fill="currentColor" /></svg>;
}
function MenuIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
}
function ScissorsIcon() {
  return (
    <svg className="pe-scissors" viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <circle cx="46" cy="12" r="7" /><circle cx="46" cy="30" r="7" /><path d="M40 16L20 26M40 26L22 18" />
        <path d="M14 30a20 20 0 1 0 22 16" strokeDasharray="7 7" />
      </g>
    </svg>
  );
}
function CameraIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>;
}
function BookIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3zM21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M5.5 9h4M5.5 12h4M14.5 9h4M14.5 12h4" stroke="currentColor" strokeWidth="1.4" /></svg>;
}
function ChatIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 3h18v13H8l-5 5z" fill="currentColor" /><path d="M7 8h10M7 11.5h7" stroke="#00a7b7" strokeWidth="1.8" /></svg>;
}
function SocialIcon({ name }: { name: (typeof SOCIAL)[number][0] }) {
  switch (name) {
    case "YouTube": return <svg viewBox="0 0 34 24" width="33" height="23" aria-hidden="true"><rect width="34" height="24" rx="6" fill="currentColor" /><path d="M13.5 7v10l9-5z" fill="#00a7b7" /></svg>;
    case "Pinterest": return <svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M12 7.5c3.4-.5 5.6 1.6 5.4 4.2-.2 2.8-2.2 4.4-4 4.1-1-.2-1.5-.9-1.5-.9L10.6 21M12.4 10l-1.4 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;
    case "Facebook": return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M0 0h24v24h-8v-9h3l.5-3.5H16V9.3c0-1 .3-1.7 1.8-1.7h1.8V4.5A24 24 0 0 0 17 4.4c-2.6 0-4.4 1.6-4.4 4.5v2.6h-3V15h3v9H0z" fill="currentColor" /></svg>;
    case "Instagram": return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="3" fill="currentColor" /><circle cx="12" cy="12.5" r="5" fill="none" stroke="#00a7b7" strokeWidth="2" /><path d="M1.5 9h5M17.5 9h5" stroke="#00a7b7" strokeWidth="2" /><circle cx="18" cy="5.5" r="1.4" fill="#00a7b7" /></svg>;
  }
}

// ---------- Helpers ----------

const slug = (value: string) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Absolute http(s) URLs pass through; anything else becomes a page on the prospect's site. */
const safeUrl = (url: string | undefined, fallback = "/") => (url && /^https?:\/\//i.test(url) ? url : `${SITE}${fallback}`);

type RichNode = Block | Inline | Text;
type Link = { label: string; href: string };
const plainText = (node: RichNode): string => (node.nodeType === "text" ? (node as Text).value : ((node as Block).content ?? []).map((child) => plainText(child as RichNode)).join(""));

/** The first hyperlink in a node, or its plain text with no target. */
function firstLink(node: RichNode): Link | undefined {
  if (node.nodeType === "hyperlink") return { label: plainText(node).trim(), href: String((node as Inline).data?.uri ?? "") };
  for (const child of (node as Block).content ?? []) {
    const found = firstLink(child as RichNode);
    if (found) return found;
  }
  return undefined;
}

const listLinks = (list: Block): Link[] => (list.content as Block[]).map((item) => firstLink(item) ?? { label: plainText(item).trim(), href: "" }).filter((l) => l.label);

const blocksOf = (document: unknown): Block[] =>
  document && typeof document === "object" && (document as Document).nodeType === "document" ? ((document as Document).content as Block[]) : [];

/** Every bulleted or numbered list in a rich text field, as link lists. */
function linkLists(document: unknown): Link[][] {
  return blocksOf(document).filter((n) => n.nodeType === "unordered-list" || n.nodeType === "ordered-list").map(listLinks);
}

/** One column per level 3 heading, with the links listed under it. */
function columnsOf(document: unknown): { title: string; links: Link[] }[] {
  const columns: { title: string; links: Link[] }[] = [];
  for (const node of blocksOf(document)) {
    if (node.nodeType === "heading-3") columns.push({ title: plainText(node).trim(), links: [] });
    else if (columns.length && (node.nodeType === "unordered-list" || node.nodeType === "ordered-list")) columns.at(-1)!.links.push(...listLinks(node));
  }
  return columns.filter((c) => c.title);
}

