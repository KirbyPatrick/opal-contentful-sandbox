"use client";

import { useState } from "react";

/**
 * A product's reserve button. Its label comes from the server (the rise_cta decision); this component never
 * talks to Optimizely. A click sends reservation_click to the site's own /api/track route, which records it
 * for the visitor in the httpOnly cookie. There is no checkout: the visitor pays at pickup.
 */
export function ReserveButton({ id, label, productName }: { id: string; label: string; productName: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function reserve() {
    if (status === "sending") return;
    setStatus("sending");
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ event: "reservation_click" }),
      });
      setStatus(response.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="jr-reserve">
      <button id={id} type="button" className="jr-button jr-reserve-button" onClick={reserve} disabled={status === "sending"} aria-describedby={`${id}-status`}>
        {label}
      </button>
      <p id={`${id}-status`} className="jr-reserve-status" role="status">
        {status === "done" && `${productName} is on hold. Pay when you pick it up.`}
        {status === "error" && "Something went wrong. Please try again."}
      </p>
    </div>
  );
}
