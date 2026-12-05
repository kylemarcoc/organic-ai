---
trigger: model_decision
description: "TanStack Router v1.79+ guardrails: file-based routes, Register augmentation, validateSearch, loaderDeps, ensureQueryData handoff, and router boundaries."
---

# TanStack Router Guardrails

## Scope and ownership

TanStack Router (`@tanstack/react-router` v1.79+ for direct Standard Schema `validateSearch` without an adapter) is an **optional** type-safe router—exclude [React Router](react-router.md) in `.agents/rules.json` when adopted. It owns `@tanstack/router-plugin/vite`, `routeTree.gen.ts`, `Register` augmentation, `createRootRouteWithContext`, `validateSearch` + `loaderDeps`, and `ensureQueryData` loader wiring; URL/blocker/404 contracts live in [Router contract mapping](../engineering/routing-and-url-state.md#router-contract-mapping).

Adjacent: [Routing & URL State](../engineering/routing-and-url-state.md), [React Router](react-router.md) (alternative), [TanStack Query](tanstack-query.md), [Zod](../../shared/zod.md), [Security](../engineering/security.md).

## Guardrails

### Do

- **Generate `routeTree.gen.ts` and register types once:** place `@tanstack/router-plugin/vite` before `@vitejs/plugin-react` in `vite.config.ts`, treat `routeTree.gen.ts` as generated, and declare `declare module '@tanstack/react-router' { interface Register { router: typeof router } }` in `src/app/router.tsx`.
- **Inject dependencies via `createRootRouteWithContext`:** pass `queryClient` (and read-only auth getters) through root context so tests and SSR stay isolated.
- **Wire `validateSearch` to `loaderDeps`:** validate search params via Zod with `.catch(...)` ([Zod](../../shared/zod.md#do)), list only loader-used keys in `loaderDeps`, and pass `deps` to `loader({ context, deps, abortController })`.
- **Coordinate loaders with [TanStack Query](tanstack-query.md#do):** set `defaultPreloadStaleTime: 0` on `createRouter`, prefetch with `context.queryClient.ensureQueryData(...)` (forwarding `abortController.signal` when needed), and read via `useSuspenseQuery(...)`.
- **Use functional search updaters and route-scoped hooks:** update params with `(prev) => ({ ...prev, ... })`, call `Route.useSearch()`, `Route.useParams()`, and `useNavigate({ from: Route.fullPath })`, set `scrollRestoration: true` on `createRouter`, and wire `pendingComponent`/`errorComponent` alongside [Router contract mapping](../engineering/routing-and-url-state.md#router-contract-mapping).

### Don't

- **Never hand-edit `routeTree.gen.ts`** or bypass `Register` inference with `as any` casts on `to` or `search`.
- **Never read search params in a `loader` without declaring them in `loaderDeps`**, or duplicate `ensureQueryData` data in router loader state.
- **Never treat `beforeLoad` auth redirects as an authorization boundary** ([Security](../engineering/security.md#dont)).
- **Never bundle heavy routes eagerly** when `autoCodeSplitting: true` or `.lazy.tsx` splitting is available ([Performance](../engineering/performance.md#dont)).

## Minimal patterns

### Typed file route with Zod `validateSearch`, `loaderDeps`, and `ensureQueryData`

```tsx
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { invoiceListQueryOptions } from '@/features/invoices/queries/invoiceQueries';

const invoiceSearchSchema = z.object({
  q: z.string().max(100).catch(''),
  page: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.coerce.number().int().min(1),
  ).catch(1),
});

export const Route = createFileRoute('/invoices/')({
  validateSearch: invoiceSearchSchema,
  loaderDeps: ({ search: { q, page } }) => ({ q, page }),
  loader: ({ context: { queryClient }, deps }) => queryClient.ensureQueryData(invoiceListQueryOptions(deps)),
  component: InvoicesRoute,
});

function InvoicesRoute() {
  const { q, page } = Route.useSearch();
  const { data } = useSuspenseQuery(invoiceListQueryOptions({ q, page }));
  return (
    <main>
      <h1>Invoices ({data.total})</h1>
      <Link to="/invoices" search={(prev) => ({ ...prev, page: prev.page + 1 })}>Next page</Link>
    </main>
  );
}
```

## Verification and references

- Run `tsc --noEmit` for end-to-end route/search inference; test malformed search fallback, `notFoundComponent`, and isolated `QueryClient` via `createMemoryHistory` ([Testing](../engineering/testing.md)).
- Docs: [TanStack Router Docs](https://tanstack.com/router/latest/docs/framework/react/overview), [Search Params](https://tanstack.com/router/latest/docs/framework/react/guide/search-params), [External Data Loading](https://tanstack.com/router/latest/docs/framework/react/guide/external-data-loading).
