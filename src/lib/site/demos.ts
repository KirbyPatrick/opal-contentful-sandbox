import { z } from "zod";
import raw from "@/data/demos.json";

// Personalized 1:1 demo pages live on the Optimizely CMS demo site. The demo kit in that repo
// (npm run demo:build) adds one entry per demo to src/data/demos.json; this file validates and reads it.
export const DEMO_SITE_ORIGIN = "https://optimizely-cms-demo-two.vercel.app";

const text = (max: number) => z.string().trim().min(1).max(max);

export const DemoEntrySchema = z.strictObject({
  prospect: text(80),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  path: z.string().regex(/^\/demos\/[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{16}\/$/),
  industry: text(80),
  description: text(400),
  buyers: z.array(z.strictObject({ name: text(60), label: text(80), description: text(240) })).max(12),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const DemosFileSchema = z
  .strictObject({ demos: z.array(DemoEntrySchema).max(500) })
  .refine((file) => new Set(file.demos.map((demo) => demo.slug)).size === file.demos.length, { message: "duplicate demo slug" });

export type DemoEntry = z.infer<typeof DemoEntrySchema>;

/** Validated demos, newest first. An invalid file shows no demos rather than breaking the directory. */
export function parseDemos(input: unknown): DemoEntry[] {
  const parsed = DemosFileSchema.safeParse(input);
  if (!parsed.success) return [];
  return [...parsed.data.demos].sort((a, b) => b.updated.localeCompare(a.updated) || a.prospect.localeCompare(b.prospect));
}

export function getDemos(): DemoEntry[] {
  return parseDemos(raw);
}

/** Always the fixed demo site origin plus a validated path; never built from other input. */
export function demoUrl(demo: DemoEntry, buyerPage = ""): string {
  return `${DEMO_SITE_ORIGIN}${demo.path}${buyerPage}`;
}
