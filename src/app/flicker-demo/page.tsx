import type { Metadata } from "next";
import { FlickerHero } from "./flicker-hero";

export const metadata: Metadata = {
  title: "Flicker demo (intentional bad example) | Juniper Row",
  robots: { index: false, follow: false },
};

/**
 * The anti-pattern, on purpose: the variant is chosen in the browser, the way a client-side testing snippet
 * does it. The server sends the default copy, the browser renders a different variant during hydration, and
 * React reports a hydration mismatch and redraws. The reserve button text also swaps after load (flicker).
 * Compare with /example, where the server decides before any HTML is sent.
 */
export default function FlickerDemoPage() {
  return (
    <div className="jr jr-flicker">
      <p className="jr-warning" role="note">
        Intentional bad example. This page picks its variant in the browser after the server has sent the HTML, so
        it flickers and logs hydration errors. <a href="/example?diag=1">See the server-side version</a>.
      </p>
      <main id="main">
        <FlickerHero />
      </main>
    </div>
  );
}
