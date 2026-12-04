---
trigger: model_decision
description: "TanStack Router guardrails: apply when planning or defining @tanstack/react-router file-based routes, routeTree.gen.ts, Register type augmentation, validateSearch, loaderDeps, ensureQueryData integration, or useBlocker."
---

# TanStack Router Guardrails

## Scope and ownership

TanStack Router (`@tanstack/react-router`) is an **optional** type-safe router guardrail—opt in when a repository adopts TanStack Router (swapping [React Router](react-router.md) into `.agents/rules.json` `exclude` so only one SPA router guardrail is active). It owns file-based route generation (`@tanstack/router-plugin/vite` + `routeTree.gen.ts`), `Register` module augmentation, typed root context (`createRootRouteWithContext`), `validateSearch` + `loaderDeps` wiring, TanStack Query `ensureQueryData` loader integration, type-safe `<Link>`/`useNavigate`, route error/not-found/pending components, and `useBlocker`.

Non-overlapping rules live in sibling docs: [Routing & URL State](../engineering/routing-and-url-state.md) owns URL-as-single-source-of-truth, search-param fallback semantics, `push` vs. `replace`, unrelated-param preservation, and deep-link/404 parity; [Architecture](../engineering/architecture.md) owns thin route shells and feature boundaries; [TanStack Query](tanstack-query.md) owns `queryOptions`, caching, freshness, and invalidation; [Zod](../../shared/zod.md) owns runtime schemas; [Error Handling](../engineering/error-handling.md) owns `AppError` normalization and stale-chunk recovery; [Security](../engineering/security.md) owns redirect validation and treating `beforeLoad` auth redirects as UX-only; and [Performance](../engineering/performance.md) owns code splitting and waterfall prevention.

## Guardrails

### Do

- **Use file-based route generation and register the router type once:** configure `@tanstack/router-plugin/vite` (placed before `@vitejs/plugin-react` in `vite.config.ts`), treat `routeTree.gen.ts` as generated output (never hand-edit it), and declare `declare module '@tanstack/react-router' { interface Register { router: typeof router } }` in `src/app/router.tsx` so `<Link>`, `useNavigate`, and `useSearch` stay strictly typed across the app.
- **Inject shared dependencies via `createRootRouteWithContext`:** pass `queryClient` (and read-only auth/session getters if needed) through root route context rather than importing mutable singletons directly into route files, keeping tests and SSR requests cleanly isolated.
- **Validate search params with `validateSearch` and feed loaders via `loaderDeps`:** validate route search params using a Zod schema with safe `.catch(...)` defaults ([Zod](../../shared/zod.md#do)), declare only the search keys a loader depends on inside `loaderDeps`, and read them in `loader({ context, deps, abortController })` so unrelated search-param edits never re-trigger loaders unnecessarily.
- **Coordinate loaders with TanStack Query (`ensureQueryData`) and avoid double caching:** set `defaultPreloadStaleTime: 0` on `createRouter` when TanStack Query owns cache freshness, prefetch via `context.queryClient.ensureQueryData(...)` in `loader` (forwarding `abortController.signal` when needed), and read data in the route component via `useSuspenseQuery(...)` ([TanStack Query](tanstack-query.md#do)).
- **Use functional search updaters and route-scoped hooks:** update query params with `<Link search={(prev) => ({ ...prev, page: 2 })}>` or `navigate({ search: (prev) => ({ ...prev, q }), replace: true })` so unrelated params survive; call `Route.useSearch()`, `Route.useParams()`, and `useNavigate({ from: Route.fullPath })` for strict route-scoped inference.
- **Define explicit `notFoundComponent`, `errorComponent`, and `pendingComponent` boundaries:** throw `notFound()` in loaders for missing resources, configure `scrollRestoration: true` on `createRouter`, apply `activeProps={{ 'aria-current': 'page' }}` on navigation links, and guard unsaved form drafts via `useBlocker({ shouldBlockFn, enableBeforeUnload })`.

### Don't

- **Never hand-edit `routeTree.gen.ts`** or bypass `Register` type augmentation with `as any` casts on `to` or `search` props.
- **Never read search params inside a `loader` without declaring them in `loaderDeps`** (breaks caching and dependency tracking) or duplicate TanStack Query server state in router loader state when `ensureQueryData` + `useSuspenseQuery` is used.
- **Never overwrite `search` with a plain object `{ page: 2 }` when unrelated search params may exist**—use a functional updater `(prev) => ({ ...prev, page: 2 })`.
- **Never treat `beforeLoad` auth checks as an authorization boundary** ([Security](../engineering/security.md#dont)) or omit `notFoundComponent` / `errorComponent` fallbacks.
- **Never bundle heavy route components eagerly when auto code splitting (`autoCodeSplitting: true`) or `.lazy.tsx` splitting is available** ([Performance](../engineering/performance.md#dont)).

## Minimal patterns

### Typed file route with Zod `validateSearch`, `loaderDeps`, and `ensureQueryData`

```tsx
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { invoiceListQueryOptions } from '@/features/invoices/queries/invoiceQueries';

const invoiceSearchSchema = z.object({
  q: z.string().max(100).catch(''),
  page: z.coerce.number().int().min(1).catch(1),
});

export const Route = createFileRoute('/invoices/')({
  validateSearch: invoiceSearchSchema,
  loaderDeps: ({ search: { q, page } }) => ({ q, page }),
  loader: ({ context: { queryClient }, deps }) =>
    queryClient.ensureQueryData(invoiceListQueryOptions(deps)),
  component: InvoicesRoute,
});

function InvoicesRoute() {
  const { q, page } = Route.useSearch();
  const { data } = useSuspenseQuery(invoiceListQueryOptions({ q, page }));

  return (
    <main>
      <h1>Invoices ({data.total})</h1>
      <Link
        to="/invoices"
        search={(prev) => ({ ...prev, page: prev.page + 1 })}
      >
        Next page
      </Link>
    </main>
  );
}
```

## Verification and references

- Run `tsc --noEmit` to confirm route paths, params, and `search` contracts typecheck end to end; verify malformed URL query params fall back cleanly via `validateSearch`, invalid IDs hit `notFoundComponent`, and `createMemoryHistory` router tests isolate `QueryClient` per test ([Testing](../engineering/testing.md)).
- Sibling references: [Routing & URL State](../engineering/routing-and-url-state.md), [React Router](react-router.md), [TanStack Query](tanstack-query.md), [Zod](../../shared/zod.md), [Architecture](../engineering/architecture.md), [Error Handling](../engineering/error-handling.md), [Security](../engineering/security.md), [Performance](../engineering/performance.md).
- Maintainer docs: [TanStack Router Docs](https://tanstack.com/router/latest/docs/framework/react/overview), [Search Params](https://tanstack.com/router/latest/docs/framework/react/guide/search-params), [External Data Loading (TanStack Query)](https://tanstack.com/router/latest/docs/framework/react/guide/external-data-loading).
