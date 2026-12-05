---
trigger: model_decision
description: "SEO and analytics guardrails: public route metadata, canonical URLs, robots/sitemaps, JSON-LD escaping, consent-gated analytics, and PII-free telemetry."
---

# React SEO and Analytics Guardrails

## Scope and ownership

Optional foundation guardrail (excluded by default in `.agents/rules.json`; enable for public, search-indexed, or analytics-instrumented pages) owning route SEO/Open Graph tags, canonical URLs, `robots.txt`/`noindex`, `sitemap.xml`, safe `JSON-LD`, consent-gated analytics, PII-free telemetry, and `<StrictMode>`/ad-blocker resilience.

Adjacent: [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [Performance](../frontend/engineering/performance.md), [Security](../frontend/engineering/security.md), [Internationalization (i18n)](../frontend/design/i18n.md), [Release & Deployment](../frontend/engineering/release-and-deployment.md).

## Guardrails

### Do

- **Match rendering to crawl needs:** use SSR, SSG, or prerendering for public SEO pages so initial HTML includes `<title>`, meta description, Open Graph, and canonical tags (not client-only `useEffect` mutations).
- **Emit clean canonicals and indexability rules:** set absolute `<link rel="canonical">` (stripping `utm_*` and non-canonical params), serve `robots.txt` + `sitemap.xml`, and apply `noindex, nofollow` (`X-Robots-Tag` or `<meta name="robots">`) on staging/previews, auth routes, and low-value faceted views.
- **Validate and escape `JSON-LD`:** validate structured data against schema.org and escape `<`, `>`, and `&` before `<script type="application/ld+json">` ([Security](../frontend/engineering/security.md)).
- **Gate non-essential analytics and marketing tags behind consent:** load tracking scripts, marketing pixels, and non-essential cookies only after consent (GDPR/ePrivacy/CCPA), honor opt-out and `navigator.globalPrivacyControl`, and offer reversible controls.
- **Centralize PII-free, deduplicated, resilient telemetry:** expose one narrow module (`src/shared/lib/analytics.ts`) with a discriminated union and stable non-localized keys ([Internationalization (i18n)](../frontend/design/i18n.md)), strip emails/tokens/free-text input ([Security](../frontend/engineering/security.md)), deduplicate `<StrictMode>` double-mounts and re-renders, and wrap calls in no-op fallbacks when blocked.

### Don't

- **Never assume client-only `useEffect` meta tags satisfy link-preview scrapers** when initial HTML lacks them.
- **Never index staging/preview builds, auth routes, or infinite faceted-filter URLs**, or emit relative/param-polluted canonicals.
- **Never scatter vendor globals (`window.gtag`, `window.fbq`) in components**, emit raw PII or localized UI labels as event keys ([Internationalization (i18n)](../frontend/design/i18n.md)), or fire duplicate conversions/pageviews under `<StrictMode>`.
- **Never let blocked tracking scripts throw or disrupt navigation and form submission.**

## Minimal patterns

### Typed, consent-gated, ad-blocker-safe analytics boundary

```ts
export type AnalyticsEvent =
  | { name: 'page_viewed'; properties: { path: string } }
  | { name: 'plan_selected'; properties: { planId: string; billingCycle: 'monthly' | 'annual' } };

export interface AnalyticsTransport {
  track: (event: AnalyticsEvent) => void;
}

let activeTransport: AnalyticsTransport | null = null;

export function setAnalyticsConsent(granted: boolean, transport: AnalyticsTransport | null): void {
  const gpc = typeof navigator !== 'undefined' && 'globalPrivacyControl' in navigator && Boolean(navigator.globalPrivacyControl);
  activeTransport = granted && !gpc ? transport : null;
}

export function trackEvent(event: AnalyticsEvent): void {
  if (!activeTransport) return;
  try {
    activeTransport.track(event);
  } catch { /* Blocked scripts or storage errors must never disrupt user flows. */ }
}
```

### Safe `JSON-LD` serializer and canonical URL helper

```ts
export function buildCanonicalUrl(origin: string, pathname: string, search = '', allowedParams: ReadonlySet<string> = new Set()): string {
  const url = new URL(origin);
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\') || pathname.includes('?') || pathname.includes('#')) {
    throw new Error('Canonical pathname must be an origin-relative path.');
  }
  url.pathname = pathname;
  const kept = [...new URLSearchParams(search).entries()].filter(([k]) => allowedParams.has(k)).sort(([a], [b]) => a.localeCompare(b));
  for (const [k, v] of kept) url.searchParams.append(k, v);
  return url.toString();
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026');
}
```

## Verification and references

- Inspect initial HTML (`curl` / view-source on SSR/prerendered builds) for `<title>`, meta description, canonical, Open Graph, escaped `JSON-LD`, and `noindex` on non-production builds.
- Test with an ad-blocker and consent denied/revoked to confirm zero pre-consent requests, zero uncaught errors, and single event emission under `<StrictMode>`.
- Docs: [Google Search Central: Canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization), [Google Search Central: Structured Data](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data), [W3C Global Privacy Control](https://www.w3.org/TR/gpc/).
