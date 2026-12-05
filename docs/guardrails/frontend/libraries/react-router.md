---
trigger: model_decision
description: "React Router v7+ guardrails: unified react-router imports, Data mode createBrowserRouter, lazy routes, loader signal/Query handoff, useFetcher, and ErrorBoundary."
---

# React Router Guardrails

## Scope and ownership

React Router (`react-router` v7+) is the default multi-route SPA router for Vite React apps (swap to optional [TanStack Router](tanstack-router.md) when adopted; omit for single-view apps). It owns unified `'react-router'` imports, mode selection (Data `createBrowserRouter` vs. Declarative/Framework), lazy route modules, `loader`/`action` cancellation, `useFetcher` vs. `<Form>`/`useNavigation`, `isRouteErrorResponse` boundaries, and `<ScrollRestoration />` placement; URL/search/blocker/404 contracts live in [Router contract mapping](../engineering/routing-and-url-state.md#router-contract-mapping).

Adjacent: [Routing & URL State](../engineering/routing-and-url-state.md), [TanStack Query](tanstack-query.md), [TanStack Router](tanstack-router.md) (alternative), [Error Handling](../engineering/error-handling.md), [Security](../engineering/security.md), [Modern JavaScript](../../shared/javascript.md).

## Guardrails

### Do

- **Import from `'react-router'` (v7+) and pick mode intentionally:** avoid `'react-router-dom'` in new v7+ apps (`'react-router/dom'` only for DOM-only exports like `RouterProvider` when needed); prefer Data mode (`createBrowserRouter` + `<RouterProvider>`) for loaders, `ErrorBoundary`, `useBlocker`, and `<ScrollRestoration />`, or match an existing repo's mode.
- **Keep route modules lazy and thin:** split non-critical segments via Data-mode `lazy` routes (or `React.lazy` + `<Suspense>` in Declarative mode) per [Performance](../engineering/performance.md#do) and keep `src/routes/` shells thin ([Architecture](../engineering/architecture.md#do)).
- **Forward `request.signal` and hand off caching to TanStack Query:** pass `request.signal` in `loader` (when composing with query `signal` via `AbortSignal.any([signal, request.signal])`, verify Baseline 2024 target support per [Modern JavaScript](../../shared/javascript.md#do)) and delegate caching to `queryClient.ensureQueryData(...)` ([TanStack Query](tanstack-query.md#do)).
- **Branch route errors with `isRouteErrorResponse`:** throw `data(..., { status: 404 })` (or `new Response(..., { status: 404 })`) for missing resources, handle status codes in `ErrorBoundary` via `isRouteErrorResponse(error)`, and render safe messages ([Error Handling](../engineering/error-handling.md#do)).
- **Choose `useFetcher` vs. `<Form>` / `useNavigation`:** use `useFetcher()` for in-page non-navigating mutations/reads, and `<Form>` / `useNavigation()` for route-transitioning mutations and route-level pending UI.
- **Mount `<ScrollRestoration />` in the root layout route** (Data/Framework mode) and follow [Router contract mapping](../engineering/routing-and-url-state.md#router-contract-mapping) for `<NavLink>`, `useBlocker`, and catch-all 404s.

### Don't

- **Never use removed or legacy React Router v5/v6 APIs** (`<Switch>`, `useHistory`, `<Redirect>`, `component={...}` route prop, or `react-router-dom` in new v7+ apps).
- **Never mix Declarative `<BrowserRouter>` with Data-mode hooks** (`useLoaderData`, `useFetcher`, `useNavigation`, `useBlocker`, `<ScrollRestoration />`).
- **Never duplicate loader responses in `useState`/stores** or swallow unexpected errors in an `ErrorBoundary` without reporting.
- **Never treat client route/loader redirects as a security boundary** ([Security](../engineering/security.md#dont)), and never call `navigate(...)` during render (use `redirect(...)` in loaders or event handlers/effects).

## Minimal patterns

### Data-mode route with `ensureQueryData`, `request.signal`, and `isRouteErrorResponse`

```tsx
import {
  createBrowserRouter, data, isRouteErrorResponse, useLoaderData, useRouteError, type LoaderFunctionArgs,
} from 'react-router';
import { fetchInvoiceDetail } from '@/features/invoices/api/invoiceApi';
import { invoiceDetailQueryOptions } from '@/features/invoices/queries/invoiceQueries';
import { queryClient } from '@/app/queryClient';

export async function invoiceLoader({ params, request }: LoaderFunctionArgs) {
  if (!params.invoiceId) throw data({ message: 'Invoice not found' }, { status: 404 });
  const invoiceId = params.invoiceId;
  return queryClient.ensureQueryData({
    ...invoiceDetailQueryOptions(invoiceId),
    queryFn: ({ signal }) =>
      fetchInvoiceDetail(invoiceId, { signal: AbortSignal.any([signal, request.signal]) }),
  });
}

export function InvoiceErrorBoundary() {
  const error = useRouteError();
  return isRouteErrorResponse(error) && error.status === 404
    ? <p role="alert">This invoice could not be found.</p>
    : <p role="alert">Unable to load invoice details.</p>;
}

export function InvoiceDetailRoute() {
  const { number } = useLoaderData<typeof invoiceLoader>();
  return <main><h1>Invoice {number}</h1></main>;
}

export const router = createBrowserRouter([{
  path: '/invoices/:invoiceId',
  loader: invoiceLoader,
  Component: InvoiceDetailRoute,
  ErrorBoundary: InvoiceErrorBoundary,
}]);
```

## Verification and references

- Verify loader cancellation on rapid navigation, deep-linked 404 boundaries, `useBlocker` dirty-form prompts, and `createMemoryRouter` / `createRoutesStub` tests ([Testing](../engineering/testing.md)).
- Docs: [React Router v7 Docs](https://reactrouter.com/home), [Picking a Mode](https://reactrouter.com/start/modes), [Data Loading](https://reactrouter.com/start/data/data-loading).
