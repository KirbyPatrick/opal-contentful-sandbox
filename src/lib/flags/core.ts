import {
  createForwardingEventProcessor,
  createInstance,
  createStaticProjectConfigManager,
  OptimizelyDecideOption,
  type Client,
  type EventDispatcher,
  type LogEvent,
} from "@optimizely/optimizely-sdk";
import {
  CTA_FLAG, CTA_RULE, ENTRY_VARIABLE, HERO_FLAG, HERO_RULE,
  isCtaVariation, isEntryId, isHeroVariation, shortVisitorId,
  type CtaVariation, type HeroVariation, type TrackEvent,
} from "./ids";

/**
 * The Optimizely Feature Experimentation engine for the GTI flag demo, without any Next.js APIs so the
 * tests can run it directly. src/lib/flags/server.ts wraps it for the app.
 *
 * Choices made for Vercel's serverless functions:
 * - Static project config manager. A polling manager keeps a background timer alive, and a frozen or
 *   recycled serverless instance cannot be trusted to keep it running. Instead server.ts fetches the
 *   datafile with fetch() and a 30 second revalidate, and builds a new engine only when the revision changes.
 * - Forwarding event processor. A batch processor holds events in memory until a timer fires, and the
 *   function can freeze before that happens. The forwarding processor hands each event to the dispatcher
 *   at once; the dispatcher keeps the request's promise so the caller can await it (flushEvents).
 */

export type DatafileSource = "optimizely" | "local";

export interface FlagEngine {
  client: Client;
  ready: Promise<unknown>;
  revision: string;
  source: DatafileSource;
  pending: Set<Promise<unknown>>;
}

export interface EngineOptions {
  source: DatafileSource;
  /** false: never send events over the network (the local datafile's IDs are not a real project). */
  send: boolean;
  /** Called with a short summary for each event that was not sent. Never includes a full visitor ID. */
  onNotSent?: (summary: string) => void;
}

const LOGX = /^https:\/\/logx\.optimizely\.com\//;

/** A short, log-safe description of an event batch: event keys, flag keys and the visitor's first 8 characters. */
export function summarizeEvent(event: LogEvent): string {
  const parts: string[] = [];
  for (const visitor of event.params.visitors ?? []) {
    for (const snapshot of visitor.snapshots ?? []) {
      const flags = (snapshot.decisions ?? []).map((d) => `${d.metadata.flag_key}=${d.metadata.variation_key}`);
      for (const e of snapshot.events ?? []) {
        const what = e.key === "campaign_activated" ? `impression ${flags.join(",")}` : `event ${e.key}`;
        parts.push(`${what} visitor=${shortVisitorId(visitor.visitor_id ?? "")}`);
      }
    }
  }
  return parts.join("; ") || "empty batch";
}

export function createEngine(datafile: string, options: EngineOptions): FlagEngine {
  const parsed = JSON.parse(datafile) as { revision?: unknown };
  const revision = typeof parsed.revision === "string" ? parsed.revision : "unknown";
  const pending = new Set<Promise<unknown>>();

  const dispatcher: EventDispatcher = {
    dispatchEvent(event) {
      const request = (async () => {
        if (!options.send || !LOGX.test(event.url)) {
          options.onNotSent?.(summarizeEvent(event));
          return { statusCode: 204 };
        }
        const response = await fetch(event.url, {
          method: event.httpVerb,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(event.params),
          signal: AbortSignal.timeout(5_000),
        });
        return { statusCode: response.status };
      })().catch(() => ({ statusCode: 0 }));
      pending.add(request);
      void request.finally(() => pending.delete(request));
      return request;
    },
  };

  const client = createInstance({
    projectConfigManager: createStaticProjectConfigManager({ datafile }),
    eventProcessor: createForwardingEventProcessor(dispatcher),
  });
  return { client, ready: client.onReady({ timeout: 3_000 }), revision, source: options.source, pending };
}

/** Waits for every event sent so far (impressions and conversions). Never throws. */
export async function flushEvents(engine: FlagEngine): Promise<void> {
  await Promise.allSettled([...engine.pending]);
}

export interface FlagResult<V extends string> {
  /** The variation key, or "off" when the visitor is not in the test (flag off, or Optimizely unavailable). */
  variation: V | "off";
  /** The Contentful entry ID from the contentful_entry_id variable, if it passed the allow-list. */
  entryId: string | null;
  /** true when a preview override forced the variation (no impression is sent). */
  forced: boolean;
}

export interface Decisions {
  hero: FlagResult<HeroVariation>;
  cta: FlagResult<CtaVariation>;
}

export interface PreviewOverrides {
  hero?: HeroVariation;
  cta?: CtaVariation;
}

/**
 * Decides both flags for one visitor. The same visitor ID always lands in the same variations, because
 * Optimizely buckets by a hash of the visitor ID and the rule. A preview override forces a variation with
 * a forced decision and DISABLE_DECISION_EVENT, so no impression is counted for it.
 */
export function decideAll(engine: FlagEngine, visitorId: string, preview: PreviewOverrides = {}): Decisions {
  const user = engine.client.createUserContext(visitorId);
  const decideFlag = <V extends string>(flag: string, rule: string, forced: V | undefined, isVariation: (v: unknown) => v is V): FlagResult<V> => {
    if (forced) user.setForcedDecision({ flagKey: flag, ruleKey: rule }, { variationKey: forced });
    const decision = user.decide(flag, forced ? [OptimizelyDecideOption.DISABLE_DECISION_EVENT] : []);
    const variation = decision.enabled && isVariation(decision.variationKey) ? decision.variationKey : "off";
    const entry = decision.variables[ENTRY_VARIABLE];
    return { variation, entryId: variation !== "off" && isEntryId(entry) ? entry : null, forced: Boolean(forced) };
  };
  return {
    hero: decideFlag(HERO_FLAG, HERO_RULE, preview.hero, isHeroVariation),
    cta: decideFlag(CTA_FLAG, CTA_RULE, preview.cta, isCtaVariation),
  };
}

/** Records a conversion event for the visitor. The caller awaits flushEvents before responding. */
export function trackFor(engine: FlagEngine, visitorId: string, event: TrackEvent): void {
  engine.client.createUserContext(visitorId).trackEvent(event);
}
