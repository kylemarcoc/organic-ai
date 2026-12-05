---
trigger: model_decision
description: "Performance guardrails: Core Web Vitals (LCP/CLS/INP), lazy route splitting, image/font stability, compositor animations, waterfall prevention, and cleanup."
---

# React Performance Guardrails

## Scope and ownership

Performance owns preventive browser, image/font, layout-stability (`CLS`), main-thread/animation (`INP`), bundle/third-party script, network-waterfall, and resource-cleanup defaults, plus anti-premature-optimization discipline.

Adjacent: [React](../libraries/react.md), [Architecture](architecture.md), [Tailwind CSS](../libraries/tailwind-css.md), [TanStack Query](../libraries/tanstack-query.md), [Release & Deployment](release-and-deployment.md), [Error Handling](error-handling.md), [Motion](../libraries/motion.md), [TanStack Virtual](../libraries/tanstack-virtual.md).

## Guardrails

### Do

- **Measure in production builds first:** baseline via Chrome DevTools, React Profiler, Lighthouse, or `web-vitals` (p75 `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`); check if React Compiler is active before adding manual memoization, virtualization, or extra caches.
- **Prioritize LCP media and lazy-load below the fold:** keep LCP hero images eager (`fetchPriority="high"` in React 19+ JSX / `fetchpriority="high"` in HTML) with `width`/`height` (or `aspect-ratio`), `srcSet`/`sizes`, and AVIF/WebP; use `loading="lazy"` and `decoding="async"` below the fold.
- **Protect `CLS <= 0.1` and fonts:** size media, embeds, and skeletons explicitly (`aspect-*`), load fonts with `font-display: swap` (or `optional`) and subset/self-host where feasible, and reserve space for dynamic banners.
- **Protect `INP <= 200 ms`:** animate compositor-only properties (`transform`, `opacity`) with `motion-reduce:`, avoid DOM geometry read/write thrashing in loops, and offload heavy work via `useTransition`/`useDeferredValue`, chunking, or Web Workers.
- **Split heavy bundles intentionally:** lazy-load heavy routes, charts, and editors with `React.lazy` + `<Suspense>` inside an Error Boundary ([Error Handling](error-handling.md)), avoid mega-barrels ([Architecture](architecture.md)) and monolithic non-tree-shakeable packages, inspect `vite build` output, and `defer`/`async` or idle-load non-critical third-party scripts.
- **Eliminate network waterfalls and preserve caching:** parallelize independent reads (`Promise.all`, `useQueries`/`useSuspenseQueries`, or route loaders/prefetches), keeping hashed assets `immutable` and `index.html` `no-cache` ([Release & Deployment](release-and-deployment.md)).
- **Clean up resources on teardown:** disconnect observers (`IntersectionObserver`/`ResizeObserver`/`MutationObserver`), remove listeners, clear timers, abort requests, and revoke `URL.createObjectURL` handles.

### Don't

- **Never add speculative `React.memo`, `useMemo`, `useCallback`, or virtualization** without profiling—especially when React Compiler is active.
- **Never apply `loading="lazy"` to LCP hero images** or ship unsized media, embeds, or skeletons.
- **Never animate layout-triggering properties** (`width`, `height`, `top`, `left`, `margin`, `padding`) or interleave DOM geometry reads (`offsetHeight`, `getBoundingClientRect`) with writes in loops.
- **Never treat dev-mode timings as production evidence** (dev servers, `<StrictMode>` double-invocations, and unminified bundles skew metrics), **over-split tiny components into micro-chunks**, or load third-party scripts synchronously in `<head>`.

## Minimal patterns

### LCP hero media, lazy route + `Promise.all`, and compositor drawer (`React 19+`)

```tsx
import { lazy, Suspense, type ReactNode } from 'react';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';

const AnalyticsPage = lazy(() => import('./AnalyticsPage'));

export function HeroMedia() {
  return (
    <>
      {/* React 19+ supports camelCase fetchPriority */}
      <img src="/hero.webp" srcSet="/hero-800.webp 800w, /hero-1600.webp 1600w" sizes="100vw"
        alt="Workspace" width={1600} height={900} fetchPriority="high" className="aspect-video w-full object-cover" />
      <img src="/detail.webp" alt="Detail" width={800} height={450} loading="lazy" decoding="async" />
    </>
  );
}

export const AnalyticsRoute = () => (
  <ErrorBoundary><Suspense fallback={<div className="h-96 animate-pulse motion-reduce:animate-none" />}><AnalyticsPage /></Suspense></ErrorBoundary>
);

export function DrawerPanel({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    // React 19+ supports boolean inert={false}.
    <aside aria-hidden={!open} inert={!open}
      className={`fixed inset-y-0 right-0 w-80 transition-[transform,opacity] duration-200 motion-reduce:transition-none ${
        open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-full opacity-0'
      }`}>
      {children}
    </aside>
  );
}
```

```ts
// Parallelize independent reads in an api/ module (avoid waterfalls; check res.ok).
export async function fetchSummaryPair(signal: AbortSignal) {
  const [accountRes, metricsRes] = await Promise.all([
    fetch('/api/account', { signal }),
    fetch('/api/metrics', { signal }),
  ]);
  if (!accountRes.ok || !metricsRes.ok) throw new Error('Summary request failed');
  return Promise.all([accountRes.json(), metricsRes.json()]);
}
```

## Verification and references

- Inspect `vite build` chunk output on dependency/splitting changes and verify production `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1` via DevTools Performance/Network and React DevTools Profiler.
- Docs: [Web Vitals](https://web.dev/articles/vitals), [Optimize INP](https://web.dev/articles/optimize-inp), [React Compiler](https://react.dev/learn/react-compiler/introduction).
