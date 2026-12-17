import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { createEngine, decideAll, flushEvents, trackFor } from "../src/lib/flags/core";
import { CTA_ENTRY, HERO_ENTRY, parseProductText, PRODUCTS } from "../src/lib/flags/defaults";
import { isCtaVariation, isEntryId, isHeroVariation, isTrackEvent, isVisitorId, VISITOR_ROUTE } from "../src/lib/flags/ids";

const DATAFILE = readFileSync(new URL("../data/datafile.json", import.meta.url), "utf8");
const visitor = () => randomUUID().replaceAll("-", "");

async function engineWithLog() {
  const log: string[] = [];
  const engine = createEngine(DATAFILE, { source: "local", send: false, onNotSent: (s) => log.push(s) });
  await engine.ready;
  return { engine, log };
}

describe("flag demo allow-lists", () => {
  it("accepts only well-formed visitor IDs", () => {
    assert.ok(isVisitorId(visitor()));
    for (const bad of ["", "abc", "A".repeat(32), `${"a".repeat(31)}-`, "../../etc/passwd", "a".repeat(33), null, 42]) assert.ok(!isVisitorId(bad), String(bad));
  });
  it("accepts only Contentful-style entry IDs", () => {
    assert.ok(isEntryId("ex-he-promo-deals"));
    for (const bad of ["", "-start", "has space", "x".repeat(65), "<script>", null]) assert.ok(!isEntryId(bad), String(bad));
  });
  it("accepts only known variations and events", () => {
    assert.ok(isHeroVariation("lifestyle") && isHeroVariation("product") && !isHeroVariation("off") && !isHeroVariation("DEALS"));
    assert.ok(isCtaVariation("reserve_now") && isCtaVariation("reserve_for_pickup") && !isCtaVariation("buy"));
    assert.ok(isTrackEvent("reservation_click") && !isTrackEvent("purchase"));
  });
  it("matches only the demo routes", () => {
    for (const ok of ["/example", "/example/", "/flicker-demo"]) assert.ok(VISITOR_ROUTE.test(ok), ok);
    for (const no of ["/examples", "/example/x", "/placeholder", "/"]) assert.ok(!VISITOR_ROUTE.test(no), no);
  });
  it("parses product text", () => {
    assert.deepEqual(parseProductText("Flower | 3.5 g"), { category: "Flower", size: "3.5 g" });
    assert.equal(PRODUCTS.length, 8);
  });
});

describe("server-side decisions with the local datafile", () => {
  it("splits visitors roughly 50/50 and maps each variation to its Contentful entry", async () => {
    const { engine } = await engineWithLog();
    const counts = { hero: { lifestyle: 0, product: 0, off: 0 }, cta: { reserve_now: 0, reserve_for_pickup: 0, off: 0 } };
    for (let i = 0; i < 1000; i++) {
      const d = decideAll(engine, visitor());
      counts.hero[d.hero.variation]++;
      counts.cta[d.cta.variation]++;
      if (d.hero.variation !== "off") assert.equal(d.hero.entryId, HERO_ENTRY[d.hero.variation]);
      if (d.cta.variation !== "off") assert.equal(d.cta.entryId, CTA_ENTRY[d.cta.variation]);
    }
    assert.equal(counts.hero.off + counts.cta.off, 0);
    for (const n of [counts.hero.lifestyle, counts.hero.product, counts.cta.reserve_now, counts.cta.reserve_for_pickup]) assert.ok(n > 420 && n < 580, `count ${n}`);
  });

  it("gives the same visitor the same variations every time", async () => {
    const { engine } = await engineWithLog();
    for (let i = 0; i < 50; i++) {
      const id = visitor();
      const first = decideAll(engine, id);
      for (let j = 0; j < 3; j++) assert.deepEqual(decideAll(engine, id), first);
    }
  });

  it("sends an impression per decision, but none for preview overrides", async () => {
    const { engine, log } = await engineWithLog();
    decideAll(engine, visitor());
    await flushEvents(engine);
    assert.equal(log.filter((l) => l.startsWith("impression")).length, 2);
    log.length = 0;
    const forced = decideAll(engine, visitor(), { hero: "product", cta: "reserve_for_pickup" });
    await flushEvents(engine);
    assert.equal(forced.hero.variation, "product");
    assert.equal(forced.cta.variation, "reserve_for_pickup");
    assert.ok(forced.hero.forced && forced.cta.forced);
    assert.deepEqual(log, []);
  });

  it("tracks reservation_click and never logs a full visitor ID", async () => {
    const { engine, log } = await engineWithLog();
    const id = visitor();
    trackFor(engine, id, "reservation_click");
    await flushEvents(engine);
    assert.equal(log.length, 1);
    assert.match(log[0]!, /^event reservation_click visitor=[0-9a-f]{8}$/);
    assert.ok(!log[0]!.includes(id));
    assert.equal(engine.pending.size, 0);
  });
});
