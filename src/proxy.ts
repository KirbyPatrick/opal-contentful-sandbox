import { NextResponse, type NextRequest } from "next/server";
import { isVisitorId, VISITOR_COOKIE, VISITOR_HEADER, VISITOR_ROUTE } from "@/lib/flags/ids";

/**
 * Sets a fresh nonce and a strict Content Security Policy on every page.
 * Next.js reads the nonce from the request header and applies it to its own
 * scripts and styles. No 'unsafe-inline' for scripts or styles; images only
 * from this site and Contentful's image CDN; framing only by Contentful's
 * Live preview pane.
 *
 * For the GTI flag demo (/example and /flicker-demo) it also gives each visitor a random ID in an httpOnly
 * cookie, passes it to the page in a request header (removing any copy a browser sent), and marks the
 * response private, no-store, because the HTML is per visitor. It makes no Optimizely decisions: those run
 * in the page's Node.js server component.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  // Contentful's Live preview pane and Optimizely Web Experimentation's visual editor may embed
  // the site; no other site can. The browser may not send the draft cookie inside the frame, so
  // framing cannot depend on it. The site has no logins or sensitive actions, so allowing these
  // two apps to frame it is low risk.
  const frameAncestors = "'self' https://app.contentful.com https://app.optimizely.com";
  // The /placeholder prospect page carries the Optimizely Web Experimentation snippet, which applies
  // variations with inline styles and runs experiment code with eval, and the visual editor loads its own
  // scripts, styles and images from optimizely.com. That page alone gets those allowances; every other page
  // stays strict. /example runs Feature Experimentation on the server instead, so it needs none of them.
  const optimizelyWeb = /^\/placeholder\/?$/.test(request.nextUrl.pathname);
  const OPTLY = "https://*.optimizely.com https://cdn.optimizely.com";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev || optimizelyWeb ? " 'unsafe-eval'" : ""}${optimizelyWeb ? ` ${OPTLY}` : ""}`,
    // A nonce in style-src would disable 'unsafe-inline', so the Optimizely page leaves it out.
    optimizelyWeb ? `style-src 'self' 'unsafe-inline' ${OPTLY}` : `style-src 'self' 'nonce-${nonce}'`,
    `img-src 'self' data: https://images.ctfassets.net https://app-epsakirbyas29ma1p001.cms.optimizely.com${optimizelyWeb ? ` ${OPTLY}` : ""}`,
    `font-src 'self'${optimizelyWeb ? ` data: ${OPTLY}` : ""}`,
    `connect-src 'self'${optimizelyWeb ? ` ${OPTLY}` : ""}`,
    // The snippet frames a helper page on a<account>.cdn.optimizely.com for visitor tracking.
    ...(optimizelyWeb ? [`frame-src 'self' ${OPTLY}`] : []),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  // Only the proxy may set the visitor header; a browser-sent copy is dropped on every route.
  requestHeaders.delete(VISITOR_HEADER);

  const visitorRoute = VISITOR_ROUTE.test(request.nextUrl.pathname);
  let newVisitor: string | undefined;
  if (visitorRoute) {
    const existing = request.cookies.get(VISITOR_COOKIE)?.value;
    const visitor = isVisitorId(existing) ? existing : (newVisitor = crypto.randomUUID().replaceAll("-", ""));
    requestHeaders.set(VISITOR_HEADER, visitor);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  if (visitorRoute) {
    response.headers.set("Cache-Control", "private, no-store");
    if (newVisitor) {
      response.cookies.set({
        name: VISITOR_COOKIE,
        value: newVisitor,
        httpOnly: true,
        sameSite: "lax",
        secure: !isDev,
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
      });
    }
  }
  return response;
}

export const config = {
  matcher: [
    {
      // Anchored so only /api/... and exact file names are skipped (a brand slug like "apiary" still gets the CSP).
      source: "/((?!api/|api$|_next/static/|_next/image|favicon\\.ico$|icon\\.svg$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
    // The GTI demo routes always run the proxy, prefetch or not, so a browser-sent x-visitor-id can never
    // reach the page and every response gets Cache-Control: private, no-store.
    { source: "/(example|flicker-demo)" },
  ],
};
