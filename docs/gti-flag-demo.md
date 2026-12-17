# GTI flag demo (`/example`)

A demo for Green Thumb Industries (GTI). It shows Optimizely Feature Experimentation choosing content variants **on the server** in a headless Next.js (App Router) site, with the variant copy in Contentful, without hydration errors or flicker. The brand, Juniper Row, is invented. No RISE or GTI names, logos or copy are used.

- Live page: `/example` (add `?diag=1` for the diagnostics strip)
- Bad example: `/flicker-demo` (decides in the browser on purpose, so it flickers and logs hydration errors)

## How it works

1. **Proxy** (`src/proxy.ts`, Node.js runtime, no SDK): on `/example` and `/flicker-demo` it gives each visitor a random 32-character ID in an httpOnly cookie (`vid`, SameSite Lax, Secure in production), passes it to the page in a request header after deleting any copy the browser sent, sets the CSP nonce, and marks the response `Cache-Control: private, no-store`.
2. **Server component** (`src/app/example/page.tsx`): asks the Optimizely Node SDK for two flags for that visitor ID.
   - `hero_banner` (rule `hero_banner_test`): `lifestyle` or `product` picks the hero (lifestyle image vs product image test).
   - `rise_cta` (rule `rise_cta_test`): `reserve_now` or `reserve_for_pickup` picks the reserve button text.
   - Each variation's `contentful_entry_id` variable names a Contentful entry.
3. **Contentful** (`src/lib/flags/content.ts`): reads those entries from the Delivery API with the read-only token, cached for 30 seconds. If anything fails, the built-in copy in `src/lib/flags/defaults.ts` is used, so the page never goes blank.
4. **Browser**: gets finished HTML. Client components (store picker, reserve button, diagnostics) only receive props and never call the SDK.
5. **Conversion**: a reserve click posts `{"event":"reservation_click"}` to `/api/track`. The server tracks it for the visitor in the cookie and waits for delivery before responding.

### Vercel choices

- **Decisions run in Node.js** server components and route handlers, never in the proxy.
- **Static config manager, not a poller.** Serverless instances freeze and recycle, so a background poller is unreliable. `src/lib/flags/server.ts` fetches the datafile with `fetch()` and `revalidate: 30`, and builds a new SDK instance only when the revision changes.
- **Forwarding event processor.** Each event goes out immediately. The page waits for impressions with `after()`, and `/api/track` awaits the conversion before responding, so a frozen function cannot drop events.
- **No caching of the page.** `/example` is `private, no-store` because the HTML is per visitor. Cloudflare and Vercel's CDN both honor this.

### Without an SDK key

If `OPTIMIZELY_SDK_KEY` is not set, or the datafile cannot be fetched, the site uses `data/datafile.json`. It defines the same flags, variables, rules and event at a 50/50 split. In this mode events are **not** sent to Optimizely: the local datafile is not a real project. The server logs a one-line summary instead, with the visitor ID cut to 8 characters.

## Contentful entries (sandbox environment `opal-sandbox`)

| Optimizely variation | `contentful_entry_id` | Copy |
|---|---|---|
| `hero_banner` / `lifestyle` | `6ROAqcO5MvtRRTdZmnA8Iy` | Your neighbors already know us. Come say hi. |
| `hero_banner` / `product` | `4FH7qEn0lyhhKsXWUC2rZ0` | Flower, edibles, and pre-rolls, ready for pickup today |
| `rise_cta` / `reserve_now` | `ex-ct-reserve-now` | Reserve now |
| `rise_cta` / `reserve_for_pickup` | `ex-ct-reserve-for-pickup` | Reserve for pickup |

When the flag is off, the page shows `ex-he-home` and the "Reserve now" label. The 8 products are in `ex-cg-menu` (items `ex-it-menu-*`) and the info cards are in `ex-cg-info` (items `ex-it-info-*`). All of it is defined in `seed/brands/example.ts`. Use `npm run seed -- --brand example` after a change.

## Optimizely setup (click by click)

In app.optimizely.com, open your **Feature Experimentation** project. To create one: **Projects > Create New Project > Feature Experimentation**.

**Event**
1. **Events > Create New Event**. Key: `reservation_click`. Category: Other. Save.

**Flag 1: hero**
1. **Flags > Create New Flag**. Name and key: `hero_banner`. Create.
2. **Variables** tab: **Add Variable > String**. Key `contentful_entry_id`, default value `ex-he-home`. Save.
3. **Variations** tab: **Add Variation**.
   - Key `lifestyle`, `contentful_entry_id` = `6ROAqcO5MvtRRTdZmnA8Iy`. Save.
   - Add another: key `product`, `contentful_entry_id` = `4FH7qEn0lyhhKsXWUC2rZ0`. Save.
4. Pick the **Development** environment at the top. Click **Add Rule > A/B Test**.
   - Key: `hero_banner_test`. Audience: Everyone. Traffic: 100%.
   - Variations: `lifestyle` 50%, `product` 50%. Metrics: add `reservation_click`. Save.
5. Turn the rule on (**Run**), then switch the flag **On** for Development.
6. Repeat steps 4 and 5 in **Production** when you are ready to go live.

**Flag 2: reserve button**
1. Same steps with key `rise_cta`. Variable `contentful_entry_id` with default `ex-ct-reserve-now`.
2. Variations:
   - `reserve_now` -> `ex-ct-reserve-now`
   - `reserve_for_pickup` -> `ex-ct-reserve-for-pickup`
3. A/B rule `rise_cta_test`, 50/50, metric `reservation_click`.

**SDK keys**
- **Settings > Environments** lists one SDK key per environment.
- Use the Development key for Vercel **Preview** and the Production key for Vercel **Production**.

The keys must match the ones above exactly: the page only accepts these variation keys and these entry ID formats.

## Vercel

**Environment variables.** Set these in the Vercel dashboard, never in code. Go to **Project > Settings > Environment Variables**.

| Variable | Preview | Production |
|---|---|---|
| `OPTIMIZELY_SDK_KEY` | Development SDK key | Production SDK key |
| `CONTENTFUL_SPACE_ID` | already set | already set |
| `CONTENTFUL_ENVIRONMENT_ID` | already set (`opal-sandbox`) | already set |
| `CONTENTFUL_DELIVERY_TOKEN` | already set (read-only Delivery token) | already set |

Mark `OPTIMIZELY_SDK_KEY` as **Sensitive**, then **Redeploy** the latest deployment. This repo's `CONTENTFUL_ENVIRONMENT_ID` is the spec's `CONTENTFUL_ENVIRONMENT`.

**Deploy.**
- Pushing any branch builds a Preview deployment. Pushing `main` deploys Production.
- To use the CLI instead (pinned version):

```bash
npx vercel@66.2.0 link
```

```bash
npx vercel@66.2.0 env add OPTIMIZELY_SDK_KEY preview
```

```bash
npx vercel@66.2.0 env add OPTIMIZELY_SDK_KEY production
```

```bash
npx vercel@66.2.0 deploy
```

```bash
npx vercel@66.2.0 deploy --prod
```

`?preview_hero=` and `?preview_cta=` work only when `VERCEL_ENV` is not `production`. They force a variation without sending an impression.

## Run and verify locally

```bash
npm run build && npx next start -p 3100 > /tmp/gti.log 2>&1 &
```

```bash
npm run verify:gti -- http://localhost:3100 --log /tmp/gti.log --screenshots ./screenshots
```

The script prints pass or fail for each of these 7 checks:
1. The 50/50 split holds, and variants stay the same for a returning visitor.
2. The correct copy is in the first HTML, including with JavaScript off.
3. There are no hydration messages in the console.
4. The headline doesn't change after hydration.
5. A reserve click sends `reservation_click`.
6. Headers, CSP and cookie flags are correct, and spoofed, oversized and cross-site requests are rejected.
7. `/flicker-demo` does show hydration errors.

Against a deployment, add `--production` for production URLs and lower `--visitors`. Each visitor is a real impression once an SDK key is set.

## Security notes

- **CSP:** nonce-based, with no `unsafe-inline` or `unsafe-eval` on `/example`. There are no inline styles and no `dangerouslySetInnerHTML`. The Optimizely Web snippet was removed from `/example` only. `/placeholder` still has it.
- **Allow-lists:** visitor ID, entry ID, variation keys, event name and preview values. See `src/lib/flags/ids.ts`.
- **`/api/track` limits:**
  - Same origin only.
  - JSON only, at most 1 KB.
  - Strict schema: one event, no extra fields.
  - Visitor taken from the cookie only.
  - Generic errors.
  - 10 events per visitor per minute. This limit is per server instance, so on Vercel it is best effort. Use Vercel's firewall rate limiting for a hard limit.
- **Logging:** logs never include secrets or full visitor IDs.
- **Dependencies:** exact pinned versions, at least 2 weeks old.
  - `npm audit --omit=dev` is clean.
  - Two findings remain in local dev tools only, and neither ships to the site:
    - `cross-spawn` (Windows only). The fixed release is under a week old.
    - `minimatch` (moderate).

## Talk track

> "Your current tool runs in the browser. Next.js has already drawn the page on the server, then the snippet changes it after the fact. React compares the two, sees they don't match, and throws away or redraws the page. That's the hydration error that blanked your menu page. Here, the decision happens on the server before any HTML exists. Optimizely picks the variant for this visitor's ID, we pull that variant's copy from Contentful, and the browser receives one finished page. The server and the browser can't disagree because the browser never decides anything. There's nothing to flicker, nothing for Cloudflare to cache wrongly, and if Optimizely or Contentful is slow, the page still renders with default copy. You get the same experiments with none of the risk to the site."
