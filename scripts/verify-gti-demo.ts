/**
 * Verifies the GTI flag demo (/example and /flicker-demo) against a running site and prints pass or fail
 * for each check. Exits 1 if anything fails.
 *
 *   npm run verify:gti -- http://localhost:3100 --log /path/to/server.log
 *   npm run verify:gti -- https://<preview-url> --production      (expects preview overrides to be off)
 *
 * Options:
 *   --log <file>         Server log to confirm reservation_click was handed to the SDK (local runs only).
 *   --production         Expect ?preview_hero= and ?preview_cta= to be ignored (VERCEL_ENV=production).
 *   --visitors <n>       Visitors for the split check (default 200). Each one is a real impression when
 *                        OPTIMIZELY_SDK_KEY is set, so keep it low against a live project.
 *   --screenshots <dir>  Also save full-page screenshots at 375, 768, 1280 and 1440 px wide.
 *
 * Never prints cookies or full visitor IDs.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type ConsoleMessage } from "playwright";
import { CTA_COPY, DEFAULT_CTA, DEFAULT_HERO, HERO_COPY } from "../src/lib/flags/defaults";
import { isCtaVariation, isHeroVariation } from "../src/lib/flags/ids";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const option = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const BASE = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:3100").replace(/\/$/, "");
const VISITORS = Number(option("--visitors") ?? 200);
const LOG = option("--log");
const PRODUCTION = flag("--production");
const SHOTS = option("--screenshots");

type Result = { name: string; pass: boolean; detail: string };
const results: Result[] = [];
const record = (name: string, pass: boolean, detail: string) => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}: ${detail}`); };

const HYDRATION = /hydrat|#418|#423|#425|did not match|didn't match/i;
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

interface Visit { status: number; html: string; headers: Headers; cookie?: string; hero: string; cta: string }

async function visit(path: string, init: { cookie?: string; headers?: Record<string, string> } = {}): Promise<Visit> {
  const response = await fetch(`${BASE}${path}`, { redirect: "manual", headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...init.headers } });
  const html = await response.text();
  const vid = response.headers.getSetCookie().find((c) => c.startsWith("vid="));
  return {
    status: response.status,
    html,
    headers: response.headers,
    cookie: vid ? vid.split(";")[0] : init.cookie,
    hero: /data-hero-variation="([a-z_]+)"/.exec(html)?.[1] ?? "?",
    cta: /data-cta-variation="([a-z_]+)"/.exec(html)?.[1] ?? "?",
  };
}

const headlineOf = (html: string) => decode(/<h1 id="hero-headline"[^>]*>([^<]*)<\/h1>/.exec(html)?.[1] ?? "");
const buttonsOf = (html: string) => [...html.matchAll(/<button id="reserve-[a-z0-9-]+"[^>]*>([^<]*)<\/button>/g)].map((m) => decode(m[1]!));
const expectedHeadline = (v: string) => (isHeroVariation(v) ? HERO_COPY[v].headline : DEFAULT_HERO.headline);
const expectedButton = (v: string) => (isCtaVariation(v) ? CTA_COPY[v] : DEFAULT_CTA);
const diagVisitor = (html: string) => />Visitor <code>([0-9a-f]{8})<\/code>/.exec(html)?.[1];

async function splitAndStickiness() {
  const counts: Record<string, number> = {};
  const visits: Visit[] = [];
  for (let i = 0; i < VISITORS; i += 10) {
    const batch = await Promise.all(Array.from({ length: Math.min(10, VISITORS - i) }, () => visit("/example")));
    for (const v of batch) { visits.push(v); counts[`hero:${v.hero}`] = (counts[`hero:${v.hero}`] ?? 0) + 1; counts[`cta:${v.cta}`] = (counts[`cta:${v.cta}`] ?? 0) + 1; }
  }
  const share = (key: string) => (counts[key] ?? 0) / visits.length;
  const balanced = ["hero:percent_off", "hero:deals", "cta:reserve_now", "cta:reserve_for_pickup"].every((k) => share(k) >= 0.35 && share(k) <= 0.65);
  const allOk = visits.every((v) => v.status === 200 && v.cookie);
  let sticky = true;
  for (const v of visits.slice(0, 40)) {
    for (let j = 0; j < 3; j++) {
      const again = await visit("/example", { cookie: v.cookie });
      if (again.hero !== v.hero || again.cta !== v.cta) sticky = false;
    }
  }
  record("1. 50/50 split and sticky variants", balanced && allOk && sticky,
    `${visits.length} visitors: ${Object.entries(counts).sort().map(([k, n]) => `${k}=${n}`).join(", ")}; 40 visitors re-checked 3 times each: ${sticky ? "always the same" : "CHANGED"}`);
  return visits;
}

async function firstHtml(visits: Visit[]) {
  const sample = visits.slice(0, 30);
  const bad = sample.filter((v) => headlineOf(v.html) !== expectedHeadline(v.hero) || buttonsOf(v.html).length !== 8 || buttonsOf(v.html).some((b) => b !== expectedButton(v.cta)));
  const browser = await chromium.launch();
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const v = visits[0]!;
  await context.addCookies([{ name: "vid", value: v.cookie!.slice(4), url: BASE }]);
  await page.goto(`${BASE}/example`);
  const noJsHeadline = await page.locator("#hero-headline").innerText();
  const noJsButton = await page.locator("[id^=reserve-]").first().innerText();
  await browser.close();
  const noJsOk = noJsHeadline === expectedHeadline(v.hero) && noJsButton === expectedButton(v.cta);
  record("2. Correct copy in the first HTML (also with JavaScript off)", bad.length === 0 && noJsOk,
    `${sample.length - bad.length}/${sample.length} raw responses had the right headline and 8 right buttons; JS off: "${noJsHeadline}" / "${noJsButton}"`);
}

async function browserChecks() {
  const browser = await chromium.launch();
  try {
    // 3, 4 and 5: real browser, JavaScript on.
    const context = await browser.newContext();
    const page = await context.newPage();
    const consoleLines: string[] = [];
    page.on("console", (m: ConsoleMessage) => { if (["error", "warning"].includes(m.type())) consoleLines.push(`${m.type()}: ${m.text()}`); });
    page.on("pageerror", (e) => consoleLines.push(`pageerror: ${e.message}`));
    await page.addInitScript(() => {
      const w = window as unknown as { __headlineChanges: number };
      w.__headlineChanges = 0;
      document.addEventListener("DOMContentLoaded", () => {
        const h = document.getElementById("hero-headline");
        if (h) new MutationObserver(() => { w.__headlineChanges++; }).observe(h, { childList: true, characterData: true, subtree: true });
      });
    });
    const response = await page.goto(`${BASE}/example?diag=1`);
    const serverHtml = (await response?.text()) ?? "";
    await page.waitForSelector("#demo-diagnostics[data-hydrated=yes]", { timeout: 15_000 });
    await page.waitForTimeout(1_500);
    const hydrationLines = consoleLines.filter((l) => HYDRATION.test(l));
    record("3. No hydration mismatch messages", hydrationLines.length === 0,
      hydrationLines.length ? hydrationLines.join(" | ") : `none; console errors/warnings: ${consoleLines.length ? consoleLines.join(" | ") : "none"}`);

    const before = headlineOf(serverHtml);
    const after = await page.locator("#hero-headline").innerText();
    const changes = await page.evaluate(() => (window as unknown as { __headlineChanges: number }).__headlineChanges);
    record("4. Headline does not change after hydration", before === after && changes === 0 && before.length > 0,
      `server "${before}", after hydration "${after}", DOM changes ${changes}`);

    const trackResponse = page.waitForResponse((r) => r.url().endsWith("/api/track") && r.request().method() === "POST");
    await page.locator("[id^=reserve-]").first().click();
    const tracked = await trackResponse;
    const body = tracked.request().postData() ?? "";
    let logged = "not checked (no --log)";
    if (LOG) {
      await page.waitForTimeout(500);
      const lines = readFileSync(LOG, "utf8").split("\n").filter((l) => l.includes("event reservation_click"));
      logged = lines.length ? `server log: "${lines.at(-1)!.replace(/^.*\[flags\]/, "[flags]")}"` : "MISSING from server log";
    }
    const status = await page.locator("[id$=-status]").first().innerText();
    record("5. Reserve click sends reservation_click", tracked.status() === 204 && body.includes("reservation_click") && !logged.startsWith("MISSING"),
      `POST /api/track ${tracked.status()} body ${body}; ${logged}; page says "${status}"`);
    await context.close();

    // 7. The bad example must show hydration errors.
    const flickerContext = await browser.newContext();
    const flicker = await flickerContext.newPage();
    const flickerLines: string[] = [];
    flicker.on("console", (m) => { if (m.type() === "error") flickerLines.push(m.text()); });
    flicker.on("pageerror", (e) => flickerLines.push(e.message));
    const flickerResponse = await flicker.goto(`${BASE}/flicker-demo`);
    const flickerServer = headlineOf((await flickerResponse?.text()) ?? "");
    await flicker.waitForTimeout(2_000);
    const flickerAfter = await flicker.locator("#hero-headline").innerText();
    const flickerHydration = flickerLines.filter((l) => HYDRATION.test(l));
    record("7. /flicker-demo produces hydration errors (intended)", flickerHydration.length > 0,
      `${flickerHydration.length} hydration error(s), e.g. "${(flickerHydration[0] ?? "").slice(0, 120)}"; headline server "${flickerServer}" -> browser "${flickerAfter}"`);
    await flickerContext.close();

    if (SHOTS) {
      mkdirSync(SHOTS, { recursive: true });
      for (const width of [375, 768, 1280, 1440]) {
        const shotContext = await browser.newContext({ viewport: { width, height: 900 } });
        const shot = await shotContext.newPage();
        await shot.goto(`${BASE}/example`);
        await shot.waitForLoadState("networkidle");
        const overflow = await shot.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        const file = join(SHOTS, `gti-example-${width}.png`);
        await shot.screenshot({ path: file, fullPage: true });
        console.log(`      screenshot ${file} (horizontal overflow ${overflow}px)`);
        await shotContext.close();
      }
    }
  } finally {
    await browser.close();
  }
}

async function securityChecks() {
  const problems: string[] = [];
  const notes: string[] = [];
  const first = await visit("/example?diag=1");
  const h = first.headers;
  const csp = h.get("content-security-policy") ?? "";
  const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
  const directive = (name: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${name} `)) ?? "";
  if (!nonce) problems.push("CSP has no nonce");
  if (/unsafe-inline/.test(directive("script-src")) || /unsafe-inline/.test(directive("style-src"))) problems.push("CSP allows unsafe-inline");
  if (/unsafe-eval/.test(directive("script-src"))) problems.push("CSP allows unsafe-eval");
  if (/optimizely\.com/.test(directive("script-src"))) problems.push("CSP still allows the Optimizely Web snippet on /example");
  const inlineScripts = [...first.html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)];
  if (inlineScripts.some((m) => !m[1]!.includes(`nonce="${nonce}"`))) problems.push("an inline script has no nonce");
  if (/\sstyle="/.test(first.html)) problems.push("HTML has an inline style attribute");
  if (/cdn\.optimizely\.com\/js\//.test(first.html)) problems.push("Optimizely Web snippet still on /example");
  const expectHeader = (name: string, test: (v: string) => boolean) => { const v = h.get(name) ?? ""; if (!test(v)) problems.push(`${name}: "${v}"`); };
  expectHeader("strict-transport-security", (v) => /max-age=\d{7,}/.test(v));
  expectHeader("x-content-type-options", (v) => v === "nosniff");
  expectHeader("referrer-policy", (v) => v.length > 0);
  expectHeader("permissions-policy", (v) => v.length > 0);
  expectHeader("cache-control", (v) => v.includes("private") && v.includes("no-store"));
  if (h.has("x-powered-by")) problems.push("X-Powered-By present");
  notes.push(`headers ok: CSP nonce, HSTS, nosniff, Referrer-Policy, Permissions-Policy, Cache-Control "${h.get("cache-control")}"`);

  const setCookie = first.headers.getSetCookie().find((c) => c.startsWith("vid=")) ?? "";
  const cookieFlags = setCookie.split(";").slice(1).map((s) => s.trim().toLowerCase());
  for (const f of ["httponly", "samesite=lax", "secure", "path=/"]) if (!cookieFlags.includes(f)) problems.push(`cookie missing ${f}`);
  notes.push(`cookie flags: ${cookieFlags.filter((f) => !f.startsWith("expires") && !f.startsWith("max-age")).join(", ")}`);

  // Spoofed visitor header and bad cookie: the proxy must ignore both.
  const spoofId = "0123456789abcdef0123456789abcdef";
  const prefetchVariants: Record<string, string>[] = [{}, { purpose: "prefetch" }, { "next-router-prefetch": "1" }];
  for (const extra of prefetchVariants) {
    const spoofed = await visit("/example?diag=1", { headers: { "x-visitor-id": spoofId, ...extra } });
    if (diagVisitor(spoofed.html) === spoofId.slice(0, 8)) problems.push(`spoofed x-visitor-id accepted (${JSON.stringify(extra)})`);
    if (spoofed.headers.get("cache-control")?.includes("no-store") !== true) problems.push(`no-store missing (${JSON.stringify(extra)})`);
  }
  const badCookie = await visit("/example?diag=1", { cookie: "vid=../../etc" });
  if (!badCookie.headers.getSetCookie().some((c) => c.startsWith("vid="))) problems.push("invalid cookie not replaced");
  notes.push("spoofed x-visitor-id ignored (also on prefetch requests), invalid cookie replaced");

  // Preview overrides.
  const forced = await visit("/example?diag=1&preview_hero=deals&preview_cta=reserve_for_pickup", { cookie: first.cookie });
  const forcedOn = forced.hero === "deals" && forced.cta === "reserve_for_pickup" && forced.html.includes("(preview)");
  const junk = await visit("/example?diag=1&preview_hero=%3Cscript%3E&preview_cta=x", { cookie: first.cookie });
  if (junk.hero !== first.hero || junk.cta !== first.cta) problems.push("invalid preview values changed the decision");
  if (PRODUCTION ? forcedOn || forced.html.includes("(preview)") : !forcedOn) problems.push(`preview overrides ${PRODUCTION ? "work in production" : "did not work outside production"}`);
  notes.push(PRODUCTION ? "preview overrides ignored (production)" : "preview overrides work here (not production), invalid values ignored");

  // /api/track hardening.
  const origin = new URL(BASE).origin;
  const track = (init: { headers?: Record<string, string>; body?: string; method?: string; cookie?: string | null }) =>
    fetch(`${BASE}/api/track`, {
      method: init.method ?? "POST",
      headers: { origin, "content-type": "application/json", ...(init.cookie === null ? {} : { cookie: init.cookie ?? first.cookie! }), ...init.headers },
      body: init.method === "GET" ? undefined : (init.body ?? JSON.stringify({ event: "reservation_click" })),
    });
  const cases: Array<[string, Parameters<typeof track>[0], number]> = [
    ["cross-site origin", { headers: { origin: "https://evil.example" } }, 403],
    ["spoofed origin with Sec-Fetch-Site cross-site", { headers: { "sec-fetch-site": "cross-site" } }, 403],
    ["missing origin", { headers: { origin: "" } }, 403],
    ["form content type", { headers: { "content-type": "application/x-www-form-urlencoded" }, body: "event=reservation_click" }, 415],
    ["2 KB body", { body: JSON.stringify({ event: "reservation_click", pad: "x".repeat(2048) }) }, 413],
    ["unknown event", { body: JSON.stringify({ event: "purchase" }) }, 400],
    ["extra field", { body: JSON.stringify({ event: "reservation_click", visitor: "0123456789abcdef0123456789abcdef" }) }, 400],
    ["not JSON", { body: "{oops" }, 400],
    ["no visitor cookie", { cookie: null }, 400],
    ["bad visitor cookie", { cookie: "vid=../../etc" }, 400],
    ["GET", { method: "GET" }, 405],
    ["valid", {}, 204],
  ];
  for (const [name, init, expected] of cases) {
    const r = await track(init);
    const text = await r.text();
    if (r.status !== expected) problems.push(`track ${name}: ${r.status}, expected ${expected}`);
    if (text.includes("evil") || text.includes("purchase") || text.includes("oops")) problems.push(`track ${name}: response echoes input`);
  }
  const limiter = await visit("/example");
  let limited = 0;
  for (let i = 0; i < 12; i++) if ((await track({ cookie: limiter.cookie })).status === 429) limited++;
  if (limited === 0) problems.push("rate limit never triggered");
  notes.push(`/api/track rejected all ${cases.length - 1} bad requests, accepted the valid one, rate limit hit after 10`);

  record("6. Security headers, CSP, cookie flags and request rejection", problems.length === 0, problems.length ? problems.join("; ") : notes.join("; "));
}

(async () => {
  console.log(`Verifying ${BASE}${PRODUCTION ? " (production rules)" : ""}\n`);
  const visits = await splitAndStickiness();
  await firstHtml(visits);
  await browserChecks();
  await securityChecks();
  results.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  process.exit(failed.length ? 1 : 0);
})().catch((error: unknown) => {
  console.error("Verification stopped:", error instanceof Error ? error.message : "unknown error");
  process.exit(1);
});
