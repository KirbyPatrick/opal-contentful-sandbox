"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * The "Demo diagnostics" strip, shown with ?diag=1. Everything except the hydration flag is decided on the
 * server and passed in as props. The flag uses useSyncExternalStore: the server snapshot says "no", and
 * React switches to the client snapshot ("yes") right after hydration without a mismatch.
 */
export function Diagnostics(props: { visitor: string; hero: string; cta: string; entries: string; datafile: string }) {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <aside id="demo-diagnostics" className="jr-diag" aria-label="Demo diagnostics" data-hydrated={hydrated ? "yes" : "no"}>
      <strong>Demo diagnostics</strong>
      <span>Visitor <code>{props.visitor}</code></span>
      <span>Hero <code id="diag-hero">{props.hero}</code></span>
      <span>CTA <code id="diag-cta">{props.cta}</code></span>
      <span>Entries <code>{props.entries}</code></span>
      <span>Datafile <code>{props.datafile}</code></span>
      <span>Hydrated <code id="diag-hydrated">{hydrated ? "yes" : "no"}</code></span>
      <a href="/flicker-demo?diag=1">See the flicker demo</a>
    </aside>
  );
}
