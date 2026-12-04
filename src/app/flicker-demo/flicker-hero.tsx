"use client";

import { useEffect, useState } from "react";
import { CTA_COPY, DEFAULT_CTA, DEFAULT_HERO, HERO_COPY } from "@/lib/flags/defaults";

/**
 * DO NOT COPY. This is the bad example for the demo. It decides the variant in the browser during render,
 * so the browser's first render differs from the server's HTML (a hydration mismatch), and it swaps the
 * button text after load (visible flicker). The /example page avoids both by deciding on the server.
 */
function pickInBrowser() {
  if (typeof window === "undefined") return null;
  return Math.random() < 0.5 ? HERO_COPY.percent_off : HERO_COPY.deals;
}

export function FlickerHero() {
  // Deliberately impure render: the server gets null (default copy), the browser gets a random variant.
  const copy = pickInBrowser() ?? DEFAULT_HERO;
  const [cta, setCta] = useState(DEFAULT_CTA);

  useEffect(() => {
    // Like a testing snippet that loads late and rewrites the page after it is already on screen.
    const timer = setTimeout(() => setCta(Math.random() < 0.5 ? CTA_COPY.reserve_now : CTA_COPY.reserve_for_pickup), 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section id="hero-banner" className="jr-hero" aria-labelledby="hero-headline">
      <div className="jr-wrap jr-hero-inner">
        <div className="jr-hero-text">
          <p id="hero-badge" className="jr-badge">{copy.badge}</p>
          <h1 id="hero-headline">{copy.headline}</h1>
          <p id="hero-subhead" className="jr-hero-sub">{copy.subhead}</p>
          <div className="jr-hero-actions">
            <button id="reserve-flicker" type="button" className="jr-button">{cta}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
