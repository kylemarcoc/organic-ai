---
trigger: model_decision
description: "SEO and analytics guardrails: apply when planning or implementing public route metadata, canonical URLs, Open Graph, robots/noindex, sitemaps, JSON-LD structured data, consent-gated analytics, or event tracking."
---

# React SEO and Analytics Guardrails

## Scope and ownership

SEO and analytics is an **optional foundation guardrail** (excluded by default in `.agents/rules.json`; remove from `exclude` when a repository ships public, search-indexed, or analytics-instrumented pages) that owns **technical discoverability and privacy-first client instrumentation**: per-route SEO metadata and Open Graph tags, canonical URLs, `robots.txt`/`noindex` hygiene, `sitemap.xml`, safe `JSON-LD` structured data, SPA vs. SSR/prerender honesty, consent-gated analytics loading, typed PII-free tracking boundaries, `<StrictMode>`/navigation deduplication, and ad-blocker resilience.

Non-overlapping rules live in sibling docs: [Routing & URL State](../frontend/engineering/routing-and-url-state.md) owns `utm_*` query-param preservation, canonical search-param serialization, and `document.title` transitions; [Performance](../frontend/engineering/performance.md) owns `defer`/`async`/idle third-party script loading and CLS stability; [Security](../frontend/engineering/security.md) owns CSP, SRI, `Referrer-Policy`, XSS/inline-script escaping, and keeping PII out of URLs and telemetry; [Internationalization (i18n)](../frontend/design/i18n.md) owns `<html lang>`, `hreflang`, and localized metadata; [Release & Deployment](../frontend/engineering/release-and-deployment.md) owns HTTP caching and host rewrites; and [UI Craft](../frontend/design/ui-craft.md) owns honest, hype-free product copy.

## Guardrails

### Do

- **Match rendering strategy to crawl requirements:** use SSR, SSG, or static prerendering for crawl-critical public pages so bots and link-preview scrapers receive complete `<title>`, `<meta name="description">`, Open Graph, and canonical tags in the initial HTML response rather than relying on client-only `useEffect` mutations.
- **Emit clean canonical URLs and indexability directives:** set an absolute `<link rel="canonical">` on indexable routes (stripping tracking params like `utm_*` and non-canonical sort/filter permutations), serve `robots.txt` + `sitemap.xml` for public sites, and apply `noindex, nofollow` (via `X-Robots-Tag` header or `<meta name="robots">`) on staging/preview deployments, authenticated routes, and low-value faceted-search views.
- **Serialize `JSON-LD` structured data safely:** validate structured-data payloads against schema.org types and escape `<`, `>`, and `&` before embedding inside `<script type="application/ld+json">` so untrusted strings cannot break out of the script tag ([Security](../frontend/engineering/security.md)).
- **Gate non-essential analytics and marketing tags behind explicit consent:** load tracking scripts and set non-essential cookies only after matching consent is granted where required (GDPR/ePrivacy/CCPA), honor opt-out and Global Privacy Control (`navigator.globalPrivacyControl`) signals, and provide a reversible preference control.
- **Funnel all product telemetry through one typed, PII-free boundary:** expose a single narrow client module (e.g., `src/shared/lib/analytics.ts`) with a discriminated event union and schema/allowlisted properties instead of scattering raw `window.gtag`/`posthog.capture` calls across components; strip emails, tokens, and free-text user input before emission ([Security](../frontend/engineering/security.md)).
- **Deduplicate pageviews and degrade silently when blocked:** guard pageview/impression tracking against React `<StrictMode>` double-invocation and redundant route re-renders, and wrap all third-party analytics calls in safe no-op fallbacks so ad-blockers, consent denial, or script load failures never throw or block user interactions.

### Don't

- **Never assume client-only `useEffect` meta mutations satisfy social-preview scrapers or SEO-critical landing pages** when initial HTML lacks the tags.
- **Never allow staging/preview environments, private/auth pages, or infinite faceted-filter URLs to be indexed**, or emit relative/param-polluted canonical URLs.
- **Never inject raw `JSON.stringify(data)` into `<script type="application/ld+json">` without escaping `<`, `>`, and `&`.**
- **Never fire third-party marketing pixels or non-essential analytics before consent is granted** or ignore opt-out/revocation changes.
- **Never scatter untyped vendor globals (`window.gtag`, `window.fbq`) throughout UI components**, send raw PII or localized UI labels as event keys ([Internationalization (i18n)](../frontend/design/i18n.md)), or let a blocked tracking script break navigation or form submission.
- **Never fire duplicate pageviews or purchase/conversion events** on React `<StrictMode>` double-mounts or component re-renders.

## Minimal patterns

### Typed, consent-gated, ad-blocker-safe analytics boundary

```ts
export type AnalyticsEvent =
  | { name: 'page_viewed'; properties: { path: string } }
  | { name: 'plan_selected'; properties: { planId: string; billingCycle: 'monthly' | 'annual' } }
  | { name: 'signup_completed'; properties: { method: 'email' | 'oauth' } };

export interface AnalyticsTransport {
  track: (event: AnalyticsEvent) => void;
}

let activeTransport: AnalyticsTransport | null = null;

export function setAnalyticsConsent(granted: boolean, transport: AnalyticsTransport | null): void {
  const gpcEnabled = typeof navigator !== 'undefined' && 'globalPrivacyControl' in navigator && Boolean(navigator.globalPrivacyControl);
  activeTransport = granted && !gpcEnabled ? transport : null;
}

export function trackEvent(event: AnalyticsEvent): void {
  if (!activeTransport) return;
  try {
    activeTransport.track(event);
  } catch {
    // Analytics failures (blocked scripts, quota errors) must never disrupt user flows.
  }
}
```

### Safe `JSON-LD` serializer and canonical URL helper

```ts
export function buildCanonicalUrl(
  origin: string,
  pathname: string,
  search = '',
  allowedParams: ReadonlySet<string> = new Set(),
): string {
  // Construct from `origin` and reject protocol-relative paths (`//evil.com`) so origin cannot be overridden.
  const url = new URL(origin);
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.startsWith('/\\')) {
    throw new Error('Canonical pathname must be an origin-relative path.');
  }
  url.pathname = pathname;

  const incoming = new URLSearchParams(search);
  const kept = [...incoming.entries()]
    .filter(([key]) => allowedParams.has(key))
    .sort(([a], [b]) => a.localeCompare(b));
  for (const [key, value] of kept) {
    url.searchParams.append(key, value);
  }
  return url.toString();
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}
```

## Verification and references

- Inspect rendered initial HTML (via `curl` or view-source on SSR/prerendered builds) for `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph tags, valid `JSON-LD`, and `noindex` on non-production builds.
- Test with an ad-blocker enabled and with consent denied/revoked to confirm zero tracking requests fire pre-consent and zero uncaught errors occur on navigation or actions; verify single event emission under `<StrictMode>`.
- Sibling references: [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [Performance](../frontend/engineering/performance.md), [Security](../frontend/engineering/security.md), [Internationalization (i18n)](../frontend/design/i18n.md), [Release & Deployment](../frontend/engineering/release-and-deployment.md), [UI Craft](../frontend/design/ui-craft.md).
