import { FlowerArt } from "./flower-art";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { loadPageContent } from "@/lib/flags/content";
import { decideAll, flushEvents, type PreviewOverrides } from "@/lib/flags/core";
import { CATEGORIES, CTA_COPY, CTA_ENTRY, DEFAULT_CTA, DEFAULT_HERO, ENTRY_IDS, HERO_COPY, HERO_ENTRY } from "@/lib/flags/defaults";
import { isCtaVariation, isHeroVariation, isVisitorId, shortVisitorId, VISITOR_COOKIE, VISITOR_HEADER } from "@/lib/flags/ids";
import { getEngine } from "@/lib/flags/server";
import { Diagnostics } from "./diagnostics";
import { ReserveButton } from "./reserve-button";
import { StorePicker } from "./store-picker";

export const metadata: Metadata = {
  title: "Juniper Row | Dispensary menu and pickup",
  description: "Browse the menu, reserve online and pay at pickup.",
  robots: { index: false, follow: false },
};

/**
 * The Example page: a demo for Green Thumb Industries (GTI). It shows Optimizely Feature Experimentation
 * choosing content variants on the server in a headless Next.js site, with the variant copy in Contentful.
 *
 * How a request works:
 * 1. src/proxy.ts gives the visitor a random ID in an httpOnly cookie and passes it on in a request header.
 * 2. This server component asks Optimizely (Node SDK, src/lib/flags) for both flags: hero_banner picks
 *    the hero and rise_cta picks the reserve button text. Each variation names a Contentful entry.
 * 3. It reads those entries from the Delivery API (src/lib/flags/content.ts), with built-in copy as a fallback.
 * 4. The finished HTML goes to the browser. Client components only receive props; none of them call the SDK,
 *    so the server and browser always render the same thing and hydration never changes the copy.
 *
 * ?diag=1 shows the diagnostics strip. ?preview_hero= and ?preview_cta= force a variation outside production.
 * Stable IDs: #store-picker, #hero-banner, #hero-badge, #hero-headline, #hero-subhead, #category-tiles,
 * #menu, #product-grid, #product-<slug>, #reserve-<slug>, #info-cards, #demo-diagnostics.
 */
export default async function ExamplePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, requestHeaders, cookieJar] = await Promise.all([searchParams, headers(), cookies()]);
  const one = (key: string) => (typeof params[key] === "string" ? params[key] : undefined);

  const fromProxy = requestHeaders.get(VISITOR_HEADER);
  const fromCookie = cookieJar.get(VISITOR_COOKIE)?.value;
  // The proxy always sets the header; the cookie and a throwaway ID only cover requests it skipped.
  const visitorId = isVisitorId(fromProxy) ? fromProxy : isVisitorId(fromCookie) ? fromCookie : crypto.randomUUID().replaceAll("-", "");

  const preview: PreviewOverrides = {};
  if (process.env.VERCEL_ENV !== "production") {
    const hero = one("preview_hero");
    const cta = one("preview_cta");
    if (isHeroVariation(hero)) preview.hero = hero;
    if (isCtaVariation(cta)) preview.cta = cta;
  }

  const engine = await getEngine();
  const decisions = decideAll(engine, visitorId, preview);
  // Impressions are already on their way; keep the function alive until they are delivered.
  after(() => flushEvents(engine));

  const heroVariation = decisions.hero.variation;
  const ctaVariation = decisions.cta.variation;
  const content = await loadPageContent(
    decisions.hero.entryId ?? (heroVariation === "off" ? ENTRY_IDS.heroDefault : HERO_ENTRY[heroVariation]),
    decisions.cta.entryId ?? (ctaVariation === "off" ? ENTRY_IDS.ctaReserveNow : CTA_ENTRY[ctaVariation]),
    heroVariation === "off" ? DEFAULT_HERO : HERO_COPY[heroVariation],
    ctaVariation === "off" ? DEFAULT_CTA : CTA_COPY[ctaVariation],
  );

  return (
    <div className="jr" data-hero-variation={heroVariation} data-cta-variation={ctaVariation}>
      <header className="jr-header">
        <div className="jr-wrap jr-header-row">
          <a className="jr-logo" href="/example" aria-label="Juniper Row home">
            <LogoMark />
            <span>Juniper Row</span>
          </a>
          <nav className="jr-nav" aria-label="Main">
            <a href="#menu">Menu</a>
            <a href="#hero-banner">Deals</a>
            <a href="#info-cards">Pickup info</a>
          </nav>
          <StorePicker />
        </div>
      </header>

      <main id="main">
        <section id="hero-banner" className={`jr-hero jr-hero-${heroVariation}`} aria-labelledby="hero-headline">
          {heroVariation === "lifestyle" && (
            <img className="jr-hero-scene" src="/hero/lifestyle.jpg" alt="Four friends chatting outside the Juniper Row storefront at golden hour, one holding a pickup bag" width={1200} height={520} />
          )}
          <div className="jr-wrap jr-hero-inner">
            <div className="jr-hero-text">
              <p id="hero-badge" className="jr-badge">{content.hero.badge}</p>
              <h1 id="hero-headline">{content.hero.headline}</h1>
              <p id="hero-subhead" className="jr-hero-sub">{content.hero.subhead}</p>
              <div className="jr-hero-actions">
                <a className="jr-button" href="#menu">Browse the menu</a>
                <a className="jr-button jr-button-ghost" href="#info-cards">How pickup works</a>
              </div>
            </div>
            {heroVariation === "product" && (
              <img className="jr-hero-still" src="/hero/product.jpg" alt="Flower jar, pre-rolls and gummies on a shelf with price tags" width={480} height={400} />
            )}
            {heroVariation === "off" && (
              <div className="jr-hero-art" aria-hidden="true">
                <span className="jr-hero-art-text">{content.hero.badge}</span>
              </div>
            )}
          </div>
        </section>

        <section id="category-tiles" className="jr-wrap jr-section" aria-labelledby="categories-heading">
          <h2 id="categories-heading">Shop by category</h2>
          <ul className="jr-tiles">
            {CATEGORIES.map((category) => (
              <li key={category.slug}>
                <a id={`category-${category.slug}`} className="jr-tile" href="#menu">
                  <CategoryIcon slug={category.slug} />
                  <span>{category.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="menu" className="jr-wrap jr-section" aria-labelledby="menu-heading">
          <h2 id="menu-heading">{content.menuHeading}</h2>
          <ul id="product-grid" className="jr-products">
            {content.products.map((product, productIndex) => (
              <li key={product.slug} id={`product-${product.slug}`} className="jr-product">
                <FlowerArt index={productIndex} />
                <p className="jr-product-category">{product.category}</p>
                <h3>{product.name}</h3>
                <p className="jr-product-meta">
                  <span>{product.size}</span>
                  <span className="jr-price">{product.price}</span>
                </p>
                <ReserveButton id={`reserve-${product.slug}`} label={content.cta.label} productName={product.name} />
              </li>
            ))}
          </ul>
          <p className="jr-note">Reserve online and pay at pickup. There is no online checkout.</p>
        </section>

        <section id="info-cards" className="jr-wrap jr-section" aria-labelledby="info-heading">
          <h2 id="info-heading">{content.infoHeading}</h2>
          <ul className="jr-info">
            {content.info.map((card) => (
              <li key={card.slug} id={`info-${card.slug}`} className="jr-info-card">
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="jr-footer">
        <div className="jr-wrap jr-footer-row">
          <div>
            <p className="jr-logo jr-logo-footer"><LogoMark /> <span>Juniper Row</span></p>
            <p>For adults 21 and older. Keep out of reach of children.</p>
          </div>
          <ul className="jr-footer-links">
            <li><a href="#menu">Menu</a></li>
            <li><a href="#info-cards">Pickup and hours</a></li>
            <li><a href="#category-tiles">Categories</a></li>
          </ul>
        </div>
        <p className="jr-wrap jr-legal">
          Fictional company. Sample content for illustration only. A demo of server-side experimentation with Optimizely Feature Experimentation and Contentful.
        </p>
      </footer>

      {one("diag") === "1" && (
        <Diagnostics
          visitor={shortVisitorId(visitorId)}
          hero={`${heroVariation}${decisions.hero.forced ? " (preview)" : ""}`}
          cta={`${ctaVariation}${decisions.cta.forced ? " (preview)" : ""}`}
          entries={content.loadedIds.length ? content.loadedIds.join(", ") : `none (built-in copy: ${content.hero.entryId}, ${content.cta.entryId})`}
          datafile={engine.source === "optimizely" ? `Optimizely CDN, revision ${engine.revision}` : "local datafile"}
        />
      )}
    </div>
  );
}

function LogoMark() {
  return (
    <svg className="jr-logo-mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="#1F4D3A" />
      <circle cx="12" cy="19" r="4" fill="#8FB8A2" />
      <circle cx="20" cy="19" r="4" fill="#8FB8A2" />
      <circle cx="16" cy="12" r="4" fill="#E8A33D" />
    </svg>
  );
}

function CategoryIcon({ slug }: { slug: (typeof CATEGORIES)[number]["slug"] }) {
  const common = { className: "jr-tile-icon", viewBox: "0 0 48 48", width: 48, height: 48, "aria-hidden": true } as const;
  switch (slug) {
    case "flower":
      return (<svg {...common}><circle cx="24" cy="24" r="20" fill="#E7F0EA" /><path d="M24 12c5 4 6 10 0 16-6-6-5-12 0-16Z" fill="#1F4D3A" /><path d="M24 36V26" stroke="#1F4D3A" strokeWidth="2.5" strokeLinecap="round" /></svg>);
    case "vapes":
      return (<svg {...common}><circle cx="24" cy="24" r="20" fill="#F7EBD6" /><rect x="20" y="10" width="8" height="28" rx="3" fill="#1F4D3A" /><rect x="21.5" y="13" width="5" height="9" rx="1.5" fill="#E8A33D" /></svg>);
    case "edibles":
      return (<svg {...common}><circle cx="24" cy="24" r="20" fill="#F3E3E6" /><rect x="14" y="16" width="20" height="16" rx="5" fill="#B5485D" /><circle cx="20" cy="22" r="1.8" fill="#fff" /><circle cx="28" cy="26" r="1.8" fill="#fff" /></svg>);
    case "pre-rolls":
      return (<svg {...common}><circle cx="24" cy="24" r="20" fill="#E9ECF3" /><path d="M14 32 31 15l3 3-17 17Z" fill="#F4F1EA" stroke="#1F4D3A" strokeWidth="2" /><path d="m30 16 3 3 2-2-3-3Z" fill="#E8A33D" /></svg>);
  }
}
