import "server-only";
import localDatafile from "../../../data/datafile.json";
import { createEngine, type FlagEngine } from "./core";

/**
 * The app's Optimizely engine. With OPTIMIZELY_SDK_KEY set, the datafile comes from Optimizely's CDN
 * through fetch() with a 30 second revalidate (Next.js data cache), and a new engine is built only when the
 * datafile revision changes. Without a key, or if the CDN cannot be reached, it uses data/datafile.json,
 * which mirrors the flags described in docs/gti-flag-demo.md; in that mode events are summarized in the
 * server log instead of being sent, because the local datafile is not a real Optimizely project.
 *
 * Runs in the Node.js runtime only (server components and route handlers), never in the proxy.
 */

const SDK_KEY_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const LOCAL = JSON.stringify(localDatafile);

let current: FlagEngine | undefined;

const logNotSent = (summary: string) => console.info(`[flags] local datafile, not sent to Optimizely: ${summary}`);

async function fetchDatafile(sdkKey: string): Promise<string | null> {
  try {
    // The SDK key is public by design (it is the datafile's CDN path), but it is still never logged.
    const response = await fetch(`https://cdn.optimizely.com/datafiles/${sdkKey}.json`, {
      next: { revalidate: 30, tags: ["optimizely-datafile"] },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const text = await response.text();
    const parsed = JSON.parse(text) as { version?: unknown; revision?: unknown };
    return parsed.version === "4" && typeof parsed.revision === "string" ? text : null;
  } catch {
    return null;
  }
}

export async function getEngine(): Promise<FlagEngine> {
  const key = process.env.OPTIMIZELY_SDK_KEY?.trim();
  const remote = key && SDK_KEY_PATTERN.test(key) ? await fetchDatafile(key) : null;
  if (remote) {
    const revision = (JSON.parse(remote) as { revision: string }).revision;
    if (current?.source !== "optimizely" || current.revision !== revision) {
      current = createEngine(remote, { source: "optimizely", send: true });
    }
  } else if (current?.source !== "local") {
    if (key) console.warn("[flags] Optimizely datafile unavailable, using the local datafile.");
    current = createEngine(LOCAL, { source: "local", send: false, onNotSent: logNotSent });
  }
  const engine = current;
  await engine.ready.catch(() => undefined);
  return engine;
}
