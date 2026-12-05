---
trigger: model_decision
description: "Routing and URL state guardrails: URL search-param parsing/serialization, push vs. replace history, deep-link/404 parity, and transition lifecycle."
---

# React Routing and URL State Guardrails

## Scope and ownership

Routing and URL state owns shareable view state in the URL (filters, search, pagination, sorting, tabs, selections), typed boundary parsing and canonical serialization, `push` vs. `replace` history semantics, unrelated query-param preservation (`utm_*`, flags), deep-link/404 parity, and navigation lifecycle (`document.title`, scroll restoration, unsaved-draft guards).

Adjacent: [Architecture](architecture.md), [Release & Deployment](release-and-deployment.md), [Security](security.md), [Error Handling](error-handling.md), [Performance](performance.md), [Accessibility](../design/accessibility.md), [Zod](../../shared/zod.md), [React Router](../libraries/react-router.md), [TanStack Router](../libraries/tanstack-router.md).

## Guardrails

### Do

- **Treat the URL as the single source of truth for shareable state:** parse path/search params at the route boundary and derive query keys, props, and UI directly from parsed values ([State and data ownership](../../README.md#state-and-data-ownership)).
- **Validate path and search params at the boundary:** guard dynamic `/:id` decoding against `URIError` (transitioning to 404 on invalid path params) and parse search params via Zod `safeParse` with explicit fallback defaults ([Zod](../../shared/zod.md)).
- **Serialize updates canonically while preserving unrelated keys:** clone existing `URLSearchParams` before mutating route-owned keys so external params (`utm_*`, experiment flags, callback params) survive, omit empty/default values, and reset dependent params (`page`) when filters or sort change.
- **Choose `replace` vs. `push` intentionally:** use `replace` for incremental typing/filters, slider scrubs, and canonicalization; use `push` for discrete navigation (page changes, tab switches, detail routes).
- **Use router `<Link>` / `<a href>` controls:** preserve middle-click, open-in-new-tab, URL preview, and `aria-current="page"` ([Accessibility](../design/accessibility.md)).
- **Define 404 boundaries and verify deep-link parity:** keep catch-all not-found routes separate from error boundaries, and verify hard reloads on nested paths render identically to client transitions.
- **Manage transition lifecycle:** set per-route `document.title`, coordinate scroll restoration (top on new routes; preserve on Back/Forward), and guard unsaved form drafts; guard live search handlers with `event.nativeEvent.isComposing` for IME input ([i18n](../design/i18n.md#do)).

### Don't

- **Never mirror URL search params into `useState`, Zustand, or Redux** and sync via `useEffect`, which causes stale state, render loops, and broken Back/Forward navigation.
- **Never apply raw JS `Number(param)` (`""` → `0`) or `Boolean(param)` (`"false"` → `true`)** directly to query strings.
- **Never overwrite `URLSearchParams` from scratch** (`new URLSearchParams({ ... })`) or serialize unbounded JSON blobs / ephemeral UI state into URLs.
- **Never trigger full-page `window.location.href` reloads** for internal SPA navigation, and **never omit a catch-all 404/not-found boundary**.

### Router contract mapping

| Core contract | React Router | TanStack Router | Next.js App Router |
| --- | --- | --- | --- |
| Search-param validation | Parse `useSearchParams()` at route boundary with Zod | Route `validateSearch` with Zod (Standard Schema / adapter) | Validate `searchParams` prop (Server) or `useSearchParams()` (Client) with Zod |
| `push` vs. `replace` | `setSearchParams(next, { replace })` / `navigate(..., { replace })` | `navigate({ search: (prev) => ..., replace })` | `router.push(...)` vs. `router.replace(...)` |
| Active link / `aria-current` | `<NavLink>` (applies `aria-current="page"`) | `<Link activeProps={{ 'aria-current': 'page' }}>` | `<Link>` with `aria-current={isActive ? 'page' : undefined}` |
| Unsaved-changes guard | `useBlocker(isDirty)` + `beforeunload` | `useBlocker({ shouldBlockFn, enableBeforeUnload })` | `beforeunload` + guarded link/navigation handler |
| 404 / not-found boundary | Catch-all `path: '*'` route (`errorElement` in Data/Framework mode via `createBrowserRouter` / RR v7 for thrown 404s) | `notFoundComponent` + `notFound()` | Sibling `not-found.tsx` + `notFound()` |

## Minimal patterns

### Zod search-param parsing, canonical serialization, and `replace` vs. `push`

```ts
import { z } from 'zod';

const catalogSearchSchema = z.object({
  q: z.string().max(100).catch(''),
  page: z.string().trim().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1)).catch(1),
  archived: z.stringbool().catch(false),
  sort: z.enum(['updated', 'name']).catch('updated'),
});

export type CatalogSearch = z.infer<typeof catalogSearchSchema>;
export const DEFAULT_CATALOG_SEARCH: CatalogSearch = { q: '', page: 1, archived: false, sort: 'updated' };

export function parseCatalogSearch(input: string | URLSearchParams): CatalogSearch {
  const p = typeof input === 'string' ? new URLSearchParams(input) : input;
  const res = catalogSearchSchema.safeParse({
    q: p.get('q') ?? undefined,
    page: p.get('page') ?? undefined,
    archived: p.get('archived') ?? undefined,
    sort: p.get('sort') ?? undefined,
  });
  return res.success ? res.data : DEFAULT_CATALOG_SEARCH;
}

export function serializeCatalogSearch(next: CatalogSearch, currentSearch: string | URLSearchParams = ''): string {
  const p = new URLSearchParams(currentSearch); // Clone so unrelated params (utm_*, flags) survive.
  if (next.q.trim()) p.set('q', next.q); else p.delete('q');
  if (next.page > 1) p.set('page', String(next.page)); else p.delete('page');
  if (next.archived) p.set('archived', 'true'); else p.delete('archived');
  if (next.sort !== DEFAULT_CATALOG_SEARCH.sort) p.set('sort', next.sort); else p.delete('sort');
  const query = p.toString();
  return query ? `?${query}` : '';
}

export function updateCatalogSearch(
  currentSearch: string | URLSearchParams,
  patch: Partial<CatalogSearch>,
  navigate: (search: string, options: { replace: boolean }) => void,
): void {
  const current = parseCatalogSearch(currentSearch);
  const isFilterChange = patch.q !== undefined || patch.archived !== undefined || patch.sort !== undefined;
  const next: CatalogSearch = {
    ...current,
    ...patch,
    page: isFilterChange && patch.page === undefined ? 1 : (patch.page ?? current.page),
  };
  navigate(serializeCatalogSearch(next, currentSearch), { replace: isFilterChange });
}
```

Pass the canonical serialized key (`serializeCatalogSearch(search)`) to route `<ErrorBoundary resetKeys={[canonicalKey]}>` and keep `document.title` synchronized via a route effect.

## Verification and references

- Unit-test parser/serializer edge cases (`""`, `"false"`, `"0"`, `"-1"`, `"NaN"`, unknown enums, default omission, `page` reset on filter changes, and unrelated-param preservation).
- Verify nested deep-link hard reloads, Back/Forward stack (`replace` vs. `push`), 404 rendering, and `aria-current="page"` in browser tests ([Testing](testing.md)).
- Docs: [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams), [MDN History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API), [WAI-ARIA aria-current](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current).
