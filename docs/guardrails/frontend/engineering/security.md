---
trigger: model_decision
description: "Security guardrails: XSS/DOM sinks, URL/redirect validation, auth/session/CSRF/OAuth, CSP/iframes/postMessage, Server Actions, SSR serialization, and upload safety."
---

# React Security Guardrails

## Scope and ownership

Security owns cross-cutting browser and React trust boundaries: XSS/DOM sinks, URL/redirect validation, authn/authz/session/CSRF boundaries, secret/PII protection, isolation headers (`CSP`, `frame-ancestors`, `nosniff`, `Referrer-Policy`), `iframe`/`postMessage`/SRI isolation, file upload/download safety, and SSR/RSC & dependency hygiene.

Adjacent: [Architecture](architecture.md), [Release & Deployment](release-and-deployment.md), [Performance](performance.md), [Zod](../../shared/zod.md), [Axios](../../shared/axios.md), [React](../libraries/react.md), [TanStack Query](../libraries/tanstack-query.md), [Zustand](../libraries/zustand.md).

## Guardrails

### Do

- **Render text via JSX (`{value}`) and sanitize rich HTML/Markdown at the final sink:** call `DOMPurify.sanitize(...)` immediately before `dangerouslySetInnerHTML`, disable raw HTML in Markdown renderers (or apply `rehype-sanitize`), and destructure explicit allowed props.
- **Validate external URLs and internal/OAuth redirects:** allowlist `http:`/`https:` via `new URL(...)` (rejecting `javascript:`, `data:`, `vbscript:`), restrict internal `returnTo`/callbacks to same-origin relative paths blocking `//` and `/\`, and enforce `rel="noopener noreferrer"` on untrusted `target="_blank"` links (`'noopener,noreferrer'` in `window.open`).
- **Enforce authn, authz, and ownership server-side:** treat client route guards, disabled controls, and client [Zod](../../shared/zod.md) schemas strictly as UX.
- **Protect sessions, OAuth, and sign-out teardown:** prefer `HttpOnly; Secure; SameSite` cookies (or BFF) over Web Storage tokens; use OAuth 2.0 Authorization Code + PKCE with `state`/`nonce`; enforce CSRF protection on cookie writes; clear stores, query caches, and authenticated SW `CacheStorage`/`IndexedDB` on logout/account switch and broadcast via `BroadcastChannel` or `storage` events.
- **Treat bundles, `VITE_*`/`NEXT_PUBLIC_*` env vars, and URLs as public:** keep secrets, private keys, tokens, and PII off client state, query keys, errors, and unmasked telemetry; see [Release & Deployment](release-and-deployment.md) for source-map and private SSR cache-header controls.
- **Harden isolation headers and cross-origin embeds:** configure strict CSP (avoiding `unsafe-inline`/`unsafe-eval`), HTTP `frame-ancestors`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `iframe` `sandbox` + minimal `allow`, SRI for external CDN scripts, and exact `event.origin` allowlists + explicit target origins in `postMessage`.
- **Validate uploads server-side:** enforce MIME, size, and content checks on the server, never serve untrusted HTML/SVG inline on the app origin, and follow [Performance](performance.md) for `URL.createObjectURL` cleanup.
- **Guard SSR/RSC payloads, Server Actions, and advisories:** pass minimal DTOs across Server → Client boundaries (never raw DB/ORM records; pair with `import 'server-only'` per [Architecture](architecture.md)), enforce authn/authz + [Zod](../../shared/zod.md) in every Server Action, escape `<`, `>`, `&` in inline `<script>` JSON (including `type="application/json"`), never forward client `Cookie`/`Authorization` to third parties, and verify advisories against reachable versions/paths.

### Don't

- **Never call raw DOM/eval sinks** (`innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`) or spread unvalidated `{...untrusted}` props onto JSX.
- **Never trust naive `startsWith('/')` redirects** (`//`, `/\`), pass untrusted absolute URLs to credentialed `fetch`/`Axios` (`credentials: 'include'`, `withCredentials`, `Authorization`), or reflect untrusted `Origin` headers with credentials.
- **Never use OAuth Implicit flow (`#access_token=`)**, store bearer/refresh tokens in `localStorage`/`sessionStorage`, or pass `'*'` as `postMessage` targetOrigin for sensitive data.
- **Never rely on `<meta http-equiv="Content-Security-Policy">` for `frame-ancestors`** (ignored by browsers) or leave authenticated caches intact across logout/account switches.

## Minimal patterns

### Safe URL and SSR-safe internal redirect validation

```ts
export function toSafeHttpUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch { return null; }
}

export function toSafeInternalRedirect(
  raw: string | null | undefined,
  fallback = '/',
  baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://app.invalid',
): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  try {
    const base = new URL(baseOrigin || 'https://app.invalid');
    const parsed = new URL(raw, base);
    return parsed.origin === base.origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : fallback;
  } catch { return fallback; }
}
```

### Final-sink HTML sanitization and origin-checked `postMessage` (`React 19.2+`)

```tsx
// SafeHtml.tsx
import DOMPurify from 'dompurify';

export function SafeHtml({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />;
}
```

```ts
// useTrustedOriginMessage.ts
import { useEffect, useEffectEvent } from 'react';
import type { z } from 'zod';

export function useTrustedOriginMessage<T>(
  allowedOrigins: readonly string[],
  schema: z.ZodType<T>,
  onMessage: (payload: T, origin: string) => void,
): void {
  const onTrusted = useEffectEvent(onMessage); // React 19.2+
  useEffect(() => {
    const handler = (e: MessageEvent<unknown>) => {
      if (!allowedOrigins.includes(e.origin)) return;
      const parsed = schema.safeParse(e.data);
      if (parsed.success) onTrusted(parsed.data, e.origin);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [allowedOrigins, schema]);
}
```

## Verification and references

- Unit-test `toSafeHttpUrl`/`toSafeInternalRedirect` (`javascript:`, `data:`, `//evil.com`, `/\evil.com`, SSR paths), `SafeHtml` stripping, `useTrustedOriginMessage` origin rejection, and logout cache teardown.
- Inspect `vite build` output for secret/env/source-map leaks and verify `Content-Security-Policy`, `Set-Cookie`, `X-Content-Type-Options`, and `Referrer-Policy` headers.
- Docs: [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [MDN Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP).
