import Link from "next/link";
import { Img } from "@/components/site/primitives";
import { SANDBOX_BRAND_SLUGS, getBrandList } from "@/lib/site/contentful";
import { getOptimizelyBrands } from "@/lib/site/optimizely";
import type { OptimizelyBrand } from "@/lib/site/optimizely-parse";
import { isPreview, nonce } from "@/lib/site/load";
import { getDemos, demoUrl } from "@/lib/site/demos";
import { safeHex } from "@/lib/site/theme";

const VERTICALS: Record<string, string> = {
  b2b_saas: "B2B software",
  apparel_retail: "B2C retail",
  insurance: "Insurance",
  healthcare: "Healthcare",
  financial_services: "Finance",
  travel: "Travel and hospitality",
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Century Communities Juniper Ridge demo: static pages hosted on the Optimizely CMS demo site.
const CENTURY_BASE = "https://optimizely-cms-demo-two.vercel.app/century";
const CENTURY_PAGES = [
  { path: "", label: "Overview", name: "All four side by side", desc: "The standard page next to any personalized version, with X-ray." },
  { path: "/plain.html", label: "Standard page", name: "Juniper Ridge", desc: "The same community page every buyer on the interest list gets." },
  { path: "/taylor.html", label: "First-time buyer | Browsing", name: "Taylor", desc: "Works from home. Saved The Sage. Searching $400K to $500K." },
  { path: "/jordan.html", label: "Move-up buyer | Touring", name: "Jordan", desc: "Has a dog named Biscuit. Wants a big yard. Saved The Cypress." },
  { path: "/morgan.html", label: "Ready to buy | Single-story", name: "Morgan", desc: "Saved The Larkspur on Homesite 12. Prequalified." },
];

async function optimizelyBrandsOrNothing(): Promise<OptimizelyBrand[] | null> {
  try {
    return await getOptimizelyBrands();
  } catch {
    return null;
  }
}

export default async function Directory() {
  const [allBrands, optimizely, styleNonce] = await Promise.all([getBrandList(await isPreview()), optimizelyBrandsOrNothing(), nonce()]);
  const demos = getDemos();
  const brands = allBrands.filter((brand) => !SANDBOX_BRAND_SLUGS.has(brand.slug));
  // Each card shows its brand's colors. Inline styles are blocked by the CSP, so they go in a nonce'd
  // style element; slugs and colors are validated before they are written into it.
  const css = [
    ...brands.filter((brand) => SLUG.test(brand.slug)).map((brand) => `.dir-${brand.slug}{--dir-brand:${safeHex(brand.colorBrand, "#1c1c1c")};--dir-bg:${safeHex(brand.colorBackground, "#ffffff")}}`),
    ...(optimizely ?? []).filter((brand) => SLUG.test(brand.slug)).map((brand) => `.dir-ocms-${brand.slug}{--dir-brand:${safeHex(brand.colorBrand, "#1c1c1c")};--dir-bg:${safeHex(brand.colorBackground, "#ffffff")}}`),
  ].join("");
  return (
    <main id="main" className="directory">
      <style nonce={styleNonce}>{css}</style>
      <section className="directory-hero">
        <div className="container">
          <p className="eyebrow">Optimizely Opal demo environments</p>
          <h1>Two CMSs, six brands each</h1>
          <p className="lede">The same six fictional brands run on two content management systems: Contentful and Optimizely CMS. Optimizely Opal edits both. Pick a CMS, then a brand, and walk its funnel from first visit to conversion.</p>
          <nav className="directory-jump" aria-label="Jump to an environment">
            <a href="#contentful">Contentful</a>
            <a href="#optimizely-cms">Optimizely CMS</a>
          </nav>
        </div>
      </section>
      <div className="container directory-body">
        <section id="contentful" className="directory-section" aria-labelledby="contentful-title">
          <header className="directory-section-head">
            <span className="env-badge env-contentful">Contentful</span>
            <h2 id="contentful-title">Contentful environment</h2>
            <p>One composable content model in a Contentful sandbox. Opal reads and writes it through a custom tool registry.</p>
          </header>
          <ul className="directory-grid">
            {brands.map((brand) => (
              <li key={brand.slug}>
                <Link href={`/${brand.slug}`} className={`directory-card ${SLUG.test(brand.slug) ? `dir-${brand.slug}` : ""}`}>
                  <span className="directory-logo">{brand.logo ? <Img asset={brand.logo} sizes="240px" /> : brand.name}</span>
                  <span className="directory-info">
                    <span className="eyebrow">{VERTICALS[brand.vertical] ?? brand.vertical}</span>
                    <span className="directory-name">{brand.name}</span>
                    <span className="directory-desc">{brand.shortDescription}</span>
                    <span className="directory-visit" aria-hidden="true">Visit Contentful site</span>
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/example" className="directory-card directory-card-example">
                <span className="directory-logo"><span className="directory-example-mark">Example</span></span>
                <span className="directory-info">
                  <span className="eyebrow">Sandbox</span>
                  <span className="directory-name">Example</span>
                  <span className="directory-desc">A sandbox demo page, at /example.</span>
                  <span className="directory-visit" aria-hidden="true">Open page</span>
                </span>
              </Link>
            </li>
            <li>
              <Link href="/patio-enclosures" className="directory-card directory-card-example">
                <span className="directory-logo"><span className="directory-example-mark">Patio Enclosures</span></span>
                <span className="directory-info">
                  <span className="eyebrow">Sandbox</span>
                  <span className="directory-name">Patio Enclosures</span>
                  <span className="directory-desc">A recreated sunroom company home page for a demo, at /patio-enclosures.</span>
                  <span className="directory-visit" aria-hidden="true">Open page</span>
                </span>
              </Link>
            </li>
            <li>
              <Link href="/placeholder" className="directory-card directory-card-example">
                <span className="directory-logo"><span className="directory-example-mark">Leafguard</span></span>
                <span className="directory-info">
                  <span className="eyebrow">Sandbox</span>
                  <span className="directory-name">Leafguard</span>
                  <span className="directory-desc">A recreated gutter company home page for a demo, at /placeholder.</span>
                  <span className="directory-visit" aria-hidden="true">Open page</span>
                </span>
              </Link>
            </li>
          </ul>
        </section>
        <section id="optimizely-cms" className="directory-section" aria-labelledby="optimizely-title">
          <header className="directory-section-head">
            <span className="env-badge env-optimizely">Optimizely CMS</span>
            <h2 id="optimizely-title">Optimizely CMS environment</h2>
            <p>The same brands in Optimizely CMS (SaaS), served through Optimizely Graph. These sites open on their own address.</p>
          </header>
          {optimizely === null || optimizely.length === 0 ? (
            <p className="directory-unavailable">The Optimizely CMS environment could not be reached just now. <a href="https://optimizely-cms-demo-two.vercel.app">Open it directly</a>.</p>
          ) : (
            <ul className="directory-grid">
              {[...optimizely].sort((a, b) => a.name.localeCompare(b.name)).map((brand) => (
                <li key={brand.slug}>
                  <a href={brand.url} rel="noopener" className={`directory-card ${SLUG.test(brand.slug) ? `dir-ocms-${brand.slug}` : ""}`}>
                    <span className="directory-logo">
                      {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.logoAlt} decoding="async" /> : brand.name}
                    </span>
                    <span className="directory-info">
                      <span className="eyebrow">{brand.verticalLabel}</span>
                      <span className="directory-name">{brand.name}</span>
                      <span className="directory-desc">{brand.summary}</span>
                      <span className="directory-visit" aria-hidden="true">Visit Optimizely CMS site</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section id="century" className="directory-section" aria-labelledby="century-title">
          <header className="directory-section-head">
            <span className="env-badge env-optimizely">Personalized pages</span>
            <h2 id="century-title">Century Communities: Juniper Ridge</h2>
            <p>One community landing page that Mark rewrites for each buyer. Open a personalized page and click X-ray to see where each piece of content comes from. Buyers and details are simulated.</p>
          </header>
          <ul className="directory-grid">
            {CENTURY_PAGES.map((page) => (
              <li key={page.path || "overview"}>
                <a href={`${CENTURY_BASE}${page.path}`} rel="noopener" className="directory-card directory-card-century">
                  <span className="directory-logo"><span className="directory-example-mark">{page.name}</span></span>
                  <span className="directory-info">
                    <span className="eyebrow">{page.label}</span>
                    <span className="directory-name">{page.name}</span>
                    <span className="directory-desc">{page.desc}</span>
                    <span className="directory-visit" aria-hidden="true">Open page</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        {demos.length > 0 && (
          <section id="demos" className="directory-section" aria-labelledby="demos-title">
            <header className="directory-section-head">
              <span className="env-badge env-optimizely">1:1 ABM demos</span>
              <h2 id="demos-title">Prospect demos</h2>
              <p>One landing page per prospect, personalized for each buyer by Mark. Open a demo to compare the standard page with each buyer and turn on X-ray. Buyers and details are simulated.</p>
            </header>
            <ul className="directory-grid">
              {demos.map((demo) => (
                <li key={demo.slug}>
                  <a href={demoUrl(demo)} rel="noopener" className="directory-card directory-card-century">
                    <span className="directory-logo"><span className="directory-example-mark">{demo.prospect}</span></span>
                    <span className="directory-info">
                      <span className="eyebrow">{demo.industry}</span>
                      <span className="directory-name">{demo.prospect}</span>
                      <span className="directory-desc">{demo.description}</span>
                      <span className="directory-visit" aria-hidden="true">Open demo</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="footnote">Fictional companies. Sample content for illustration only.</p>
      </div>
    </main>
  );
}
