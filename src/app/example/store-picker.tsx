"use client";

import { useState } from "react";
import { STORES } from "@/lib/flags/defaults";

/** Header store selector. Three invented stores; choosing one only changes the address and hours shown. */
export function StorePicker() {
  const [slug, setSlug] = useState<string>(STORES[0].slug);
  const store = STORES.find((s) => s.slug === slug) ?? STORES[0];
  return (
    <div className="jr-store">
      <label htmlFor="store-picker">Your store</label>
      <select id="store-picker" value={slug} onChange={(event) => setSlug(event.target.value)}>
        {STORES.map((s) => (
          <option key={s.slug} value={s.slug}>{s.name}</option>
        ))}
      </select>
      <p className="jr-store-detail">{store.address}. Open {store.hours}.</p>
    </div>
  );
}
