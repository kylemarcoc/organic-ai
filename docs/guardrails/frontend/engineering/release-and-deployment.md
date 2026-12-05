---
trigger: model_decision
description: "Release and deployment guardrails: Cache-Control policies, SPA/SSR rewrites, build vs. runtime env, release SHA stamping, source maps, and service worker rollouts."
---

# React Release and Deployment Guardrails

## Scope and ownership

Release and deployment owns HTTP cache policy (`index.html`, public/private SSR HTML, `sw.js`, hashed assets), SPA/SSR rewrite boundaries, build vs. runtime env separation, release SHA stamping, production source-map controls, and service worker / rolling asset rollouts.

Adjacent: [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Security](security.md), [Performance](performance.md), [Zod](../../shared/zod.md).

## Guardrails

### Do

- **Separate `Cache-Control` policies:** serve `index.html`, public SSR HTML, and `sw.js` as `no-cache`; serve user-specific/authenticated SSR HTML as `private, no-store`; configure endpoint caching on `/api/*` (`no-store` for private data); and serve content-hashed JS/CSS/fonts/images as `public, max-age=31536000, immutable`.
- **Enforce strict SPA/SSR rewrites:** rewrite unknown routes to the app shell only for HTML requests—proxy `/api/*` to the backend and return genuine `404` (JSON `404` for `/api/*`, never `200 text/html`) for missing `.js`, `.css`, `.map`, media, or `/api/*`; align router `base` with the host path.
- **Separate build-time public env from runtime config:** validate `VITE_*`/`NEXT_PUBLIC_*` once in `src/shared/config/env.ts` ([Zod](../../shared/zod.md)), keep secrets server-only ([Security](security.md)), and inject per-stage config at runtime (or build per target) when promoting artifacts.
- **Stamp every build with a release ID:** embed commit SHA or version (`VITE_APP_RELEASE` / meta tag / header) for telemetry, logs, and live verification.
- **Protect confidential source maps:** emit `sourcemap: 'hidden'`, upload maps to telemetry keyed by release ID, and block public `.map` access unless intentional.
- **Coordinate rolling chunks and SW updates:** retain prior-release chunks for active tabs alongside [Error Handling](error-handling.md) recovery, and prompt users cleanly when a new service worker enters `waiting`.

### Don't

- **Never serve `index.html`, SSR HTML, or `sw.js` with `immutable` or long `max-age`** (traps returning sessions on stale manifests).
- **Never rewrite all paths (`/* -> /index.html`) indiscriminately** (serving `200 text/html` for missing `.js`/`.css` breaks ES modules and masks `/api/*` 404s).
- **Never promote one build with hardcoded stage endpoints across environments** or bake server secrets into public `VITE_*`/`NEXT_PUBLIC_*` vars.
- **Never force mid-session reloads** via blind `skipWaiting()` + `clients.claim()` + `window.location.reload()`, and **never purge prior-release chunks immediately on rollout**.

## Minimal patterns

### Release-metadata schema extension (paired with startup env parsing in [Zod](../../shared/zod.md))

```ts
import { z } from 'zod';

export const releaseMetaSchema = z.object({
  VITE_APP_RELEASE: z.string().trim().min(1),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production']),
});

export type ReleaseMetadata = z.infer<typeof releaseMetaSchema>;
```

### Race-free service worker update hook + `sw.js` `SKIP_WAITING` listener

```ts
import { useEffect, useRef, useState } from 'react';

export function useServiceWorkerUpdate() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const refreshing = useRef(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let active = true;
    let hadController = Boolean(navigator.serviceWorker.controller);
    let reg: ServiceWorkerRegistration | undefined;

    const onController = () => {
      if (!hadController) { hadController = true; return; } // Ignore initial claim.
      if (!refreshing.current) { refreshing.current = true; window.location.reload(); }
    };
    const track = (sw: ServiceWorker | null) => {
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (active && sw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(reg?.waiting ?? sw);
      });
    };
    const onUpdateFound = () => track(reg?.installing ?? null);

    navigator.serviceWorker.addEventListener('controllerchange', onController);
    navigator.serviceWorker.getRegistration().then((r) => {
      if (!active || !r) return;
      reg = r;
      if (r.waiting) setWaiting(r.waiting);
      if (r.installing) track(r.installing); // Catch worker already installing before listener attaches.
      r.addEventListener('updatefound', onUpdateFound);
    }).catch(() => { /* Ignore registration lookup errors in restricted or non-secure contexts. */ });

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onController);
      reg?.removeEventListener('updatefound', onUpdateFound);
    };
  }, []);

  return { updateAvailable: waiting !== null, applyUpdate: () => waiting?.postMessage({ type: 'SKIP_WAITING' }) };
}
```

```js
// sw.js: pair with prompt-driven applyUpdate(); never call skipWaiting() unconditionally on install.
self.addEventListener('message', (e) => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
```

## Verification and references

- Inspect live/preview headers for `no-cache` on entry HTML/`sw.js`, `private, no-store` on authenticated SSR HTML, `immutable` on hashed chunks, real `404` on `/assets/missing.js` and `/api/missing`, `.map` access policy, and visible release ID.
- Simulate a rollout against a cached prior-build session (chunk-load recovery + waiting SW transition) before sign-off.
- Docs: [MDN Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control), [MDN Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API), [Vite Building for Production](https://vite.dev/guide/build).
