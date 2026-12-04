import { cookies } from "next/headers";
import { z } from "zod";
import { flushEvents, trackFor } from "@/lib/flags/core";
import { isVisitorId, VISITOR_COOKIE } from "@/lib/flags/ids";
import { getEngine } from "@/lib/flags/server";

/**
 * Records a conversion for the GTI flag demo: POST {"event":"reservation_click"} from the /example page.
 *
 * - Same origin only: the Origin header must match this site, and Sec-Fetch-Site (when sent) must be same-origin.
 * - JSON only, at most 1 KB, and the event must be on the allow-list.
 * - The visitor comes from the httpOnly cookie, never from the body, so a caller cannot track for someone else.
 * - At most 10 events per visitor per minute on each server instance (best effort on serverless).
 * - The event is awaited before responding, so a frozen function cannot drop it.
 * - Errors are generic and never echo input.
 */

export const runtime = "nodejs";

const MAX_BYTES = 1024;
const WINDOW_MS = 60_000;
const LIMIT = 10;
const body = z.strictObject({ event: z.literal("reservation_click") });
const hits = new Map<string, { count: number; start: number }>();

const reply = (status: number) =>
  status === 204
    ? new Response(null, { status, headers: { "cache-control": "no-store" } })
    : Response.json({ error: "Request rejected." }, { status, headers: { "cache-control": "no-store" } });

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return false;
  const site = request.headers.get("sec-fetch-site");
  return site === null || site === "same-origin";
}

function rateLimited(visitor: string, now = Date.now()): boolean {
  if (hits.size > 5_000) {
    for (const [key, value] of hits) if (now - value.start > WINDOW_MS) hits.delete(key);
  }
  const entry = hits.get(visitor);
  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(visitor, { count: 1, start: now });
    return false;
  }
  entry.count++;
  return entry.count > LIMIT;
}

async function readLimited(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request)) return reply(403);
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return reply(415);
    if (Number(request.headers.get("content-length") ?? "0") > MAX_BYTES) return reply(413);
    const text = await readLimited(request);
    if (text === null) return reply(413);

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return reply(400);
    }
    const result = body.safeParse(parsed);
    if (!result.success) return reply(400);

    const visitor = (await cookies()).get(VISITOR_COOKIE)?.value;
    if (!isVisitorId(visitor)) return reply(400);
    if (rateLimited(visitor)) return reply(429);

    const engine = await getEngine();
    trackFor(engine, visitor, result.data.event);
    await flushEvents(engine);
    return reply(204);
  } catch {
    console.warn("[track] request failed");
    return reply(500);
  }
}
