---
trigger: model_decision
description: "React Router guardrails: apply when planning or defining React Router v7+ routes, createBrowserRouter, loaders/actions, useFetcher, useNavigation, route ErrorBoundary/isRouteErrorResponse, or useBlocker."
---

# React Router Guardrails

## Scope and ownership

React Router (`react-router` v7+) is the default multi-route SPA router for Vite React apps (use optional [TanStack Router](tanstack-router.md) instead when the target repository adopts TanStack Router, and omit a router for single-view apps). It owns unified `react-router` v7+ imports, router mode discipline (Declarative vs. Data `createBrowserRouter` vs. Framework mode), lazy route modules, `loader`/`action` cancellation and TanStack Query handoff, `useFetcher` vs. navigating `<Form>`/`useNavigation`, `isRouteErrorResponse` error boundaries, `<ScrollRestoration />`, and `useBlocker` integration.

Non-overlapping rules live in sibling docs: [Routing & URL State](../engineering/routing-and-url-state.md) owns URL-as-single-source-of-truth, Zod search-param parsing and canonical serialization, `push` vs. `replace` semantics, unrelated-param preservation, and deep-link/404 parity; [Architecture](../engineering/architecture.md) owns `src/app/router.tsx` wiring and thin `src/routes/` composition; [Error Handling](../engineering/error-handling.md) owns `AppError` normalization, redaction, and stale-chunk recovery; [Security](../engineering/security.md) owns `toSafeInternalRedirect` and treating client route guards as UX-only; [Performance](../engineering/performance.md) owns code splitting and waterfall prevention; [Accessibility](../design/accessibility.md) owns landmarks, headings, and `aria-current="page"`; [TanStack Query](tanstack-query.md) owns server caches and `queryOptions`; and [React Hook Form](react-hook-form.md) owns local form drafts.

## Guardrails

### Do

- **Import from the unified `react-router` v7+ package and honor the app's router mode:** import routing APIs from `'react-router'` (or `'react-router/dom'` only for DOM-specific exports such as `RouterProvider` when needed) rather than legacy `'react-router-dom'` in new v7+ apps; prefer **Data mode** (`createBrowserRouter` + `<RouterProvider>`) for multi-route SPAs that need loaders, route-level `ErrorBoundary`, `useBlocker`, or `<ScrollRestoration />`, and follow the target repo's established mode when extending an existing app.
- **Keep route modules lazy and thin:** split non-critical route segments via Data-mode `lazy` route modules (or `React.lazy` + `<Suspense>` in Declarative mode) so initial bundles stay lean ([Performance](../engineering/performance.md#do)), keeping `src/routes/` shells focused on route wiring and feature composition ([Architecture](../engineering/architecture.md#do)).
- **Forward `request.signal` and coordinate loaders with TanStack Query:** inside route `loader` functions, pass `request.signal` to HTTP calls so superseded navigations cancel cleanly, and delegate server caching to `queryClient.ensureQueryData(...)` ([TanStack Query](tanstack-query.md#do)) rather than caching server responses separately in router state.
- **Handle route errors and 404s explicitly with `isRouteErrorResponse`:** attach route-level `ErrorBoundary` / `errorElement` boundaries, throw `data(..., { status: 404 })` (or `new Response(..., { status: 404 })`) for missing resources, branch on `isRouteErrorResponse(error)` for HTTP status fallbacks, and render safe non-sensitive messages ([Error Handling](../engineering/error-handling.md#do)).
- **Choose `useFetcher` vs. `<Form>` / `useNavigation` intentionally:** use `useFetcher()` for in-page, non-navigating mutations or inline data reads (row toggles, quick saves, combobox lookups) and `<Form>` / `useNavigation()` for mutations that transition routes or show route-level pending UI.
- **Wire navigation lifecycle primitives cleanly:** mount `<ScrollRestoration />` in the root layout route (Data/Framework mode), use `<NavLink>` for navigation items needing `aria-current="page"`, and guard dirty forms with `useBlocker` paired with `beforeunload` ([Routing & URL State](../engineering/routing-and-url-state.md#do)).

### Don't

- **Never use removed or legacy React Router v5/v6 APIs** (`<Switch>`, `useHistory`, `<Redirect>`, `component={...}` route prop, or `react-router-dom` in new v7+ apps).
- **Never mix Declarative `<BrowserRouter>` with Data-mode-only hooks** (`useLoaderData`, `useFetcher`, `useNavigation`, `useBlocker`, `<ScrollRestoration />`), which throw runtime errors outside a Data/Framework router.
- **Never duplicate server data across both loader state and a separate `useState`/store**, or omit `request.signal` when fetching inside a `loader`.
- **Never rely on client-side loader/route redirects as a security boundary** ([Security](../engineering/security.md#dont)), or swallow unexpected errors in a catch-all `ErrorBoundary` without logging/reporting.
- **Never call `navigate(...)` directly during render** (redirect inside a `loader` via `redirect(...)` or inside an event handler/effect).

## Minimal patterns

### Data-mode route with `ensureQueryData`, `request.signal`, and `isRouteErrorResponse`

```tsx
import {
  createBrowserRouter,
  data,
  isRouteErrorResponse,
  useLoaderData,
  useRouteError,
  type LoaderFunctionArgs,
} from 'react-router';
import { fetchInvoiceDetail } from '@/features/invoices/api/invoiceApi';
import { invoiceDetailQueryOptions } from '@/features/invoices/queries/invoiceQueries';
import { queryClient } from '@/app/queryClient';

export async function invoiceLoader({ params, request }: LoaderFunctionArgs) {
  const invoiceId = params.invoiceId;
  if (!invoiceId) {
    throw data({ message: 'Invoice not found' }, { status: 404 });
  }
  return queryClient.ensureQueryData({
    ...invoiceDetailQueryOptions(invoiceId),
    queryFn: ({ signal }) =>
      fetchInvoiceDetail(invoiceId, {
        signal: AbortSignal.any([signal, request.signal]),
      }),
  });
}

export function InvoiceRouteErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <p role="alert">This invoice could not be found.</p>;
  }
  return <p role="alert">Unable to load invoice details right now.</p>;
}

export function InvoiceDetailRoute() {
  const invoice = useLoaderData<typeof invoiceLoader>();
  return <main><h1>Invoice {invoice.number}</h1></main>;
}

export const router = createBrowserRouter([
  {
    path: '/invoices/:invoiceId',
    loader: invoiceLoader,
    Component: InvoiceDetailRoute,
    ErrorBoundary: InvoiceRouteErrorBoundary,
  },
]);
```

## Verification and references

- Verify route loaders cancel in-flight requests on rapid navigation, deep-linked 404s render the not-found boundary cleanly, `useBlocker` prompts on dirty form exits, and component/router tests use `createMemoryRouter` / `createRoutesStub` ([Testing](../engineering/testing.md)).
- Sibling references: [Routing & URL State](../engineering/routing-and-url-state.md), [Architecture](../engineering/architecture.md), [Error Handling](../engineering/error-handling.md), [Security](../engineering/security.md), [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [TanStack Query](tanstack-query.md), [TanStack Router](tanstack-router.md), [React Hook Form](react-hook-form.md).
- Maintainer docs: [React Router v7 Docs](https://reactrouter.com/home), [Picking a Mode](https://reactrouter.com/start/modes), [Data Loading](https://reactrouter.com/start/data/data-loading), [Error Handling (`isRouteErrorResponse`)](https://reactrouter.com/how-to/error-boundary).
