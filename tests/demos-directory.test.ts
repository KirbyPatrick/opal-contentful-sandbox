import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DEMO_SITE_ORIGIN, demoUrl, parseDemos } from "../src/lib/site/demos";

const entry = (over: Record<string, unknown> = {}) => ({
  prospect: "Juniper Bank",
  slug: "juniper",
  path: "/demos/juniper-0123456789abcdef/",
  industry: "Banking",
  description: "A landing page for a credit union.",
  buyers: [{ name: "Ana", label: "First-time buyer", description: "Saved the starter account." }],
  updated: "2026-12-01",
  ...over,
});

test("the shipped demos file is valid", () => {
  const raw = JSON.parse(readFileSync(new URL("../src/data/demos.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(raw.demos));
  assert.equal(parseDemos(raw).length, raw.demos.length);
});

test("valid entries are listed newest first", () => {
  const demos = parseDemos({ demos: [entry(), entry({ slug: "acme", prospect: "Acme", path: "/demos/acme-fedcba9876543210/", updated: "2026-12-10" })] });
  assert.deepEqual(demos.map((d) => d.slug), ["acme", "juniper"]);
});

test("invalid files show nothing", () => {
  assert.deepEqual(parseDemos({ demos: [entry({ path: "https://evil.example/x" })] }), []);
  assert.deepEqual(parseDemos({ demos: [entry({ path: "/demos/juniper/" })] }), []);
  assert.deepEqual(parseDemos({ demos: [entry({ extra: 1 })] }), []);
  assert.deepEqual(parseDemos({ demos: [entry(), entry()] }), []);
  assert.deepEqual(parseDemos("nope"), []);
});

test("links always point at the demo site", () => {
  const demo = parseDemos({ demos: [entry()] })[0];
  assert.ok(demo);
  assert.equal(demoUrl(demo), `${DEMO_SITE_ORIGIN}/demos/juniper-0123456789abcdef/`);
});
