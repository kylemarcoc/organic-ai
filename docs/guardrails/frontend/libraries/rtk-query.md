---
trigger: model_decision
description: "RTK Query guardrails: createApi/injectEndpoints, Zod boundary validation, tag invalidation, skipToken, optimistic updates, and logout cache resets."
---

# RTK Query Guardrails

## Scope and ownership

RTK Query (`@reduxjs/toolkit/query/react`) is an **optional alternative to [TanStack Query](tanstack-query.md)** for Redux apps, owning **remote server reads, normalized caches, tag invalidation, polling, and mutation cache updates**. Use **one** server-state layer per application outside an explicit migration boundary ([Optional libraries](../../README.md#optional-libraries--tooling), [State and data ownership](../../README.md#state-and-data-ownership)).

Adjacent: [Redux Toolkit](redux-toolkit.md), [TanStack Query](tanstack-query.md) (alternative), [Zod](../../shared/zod.md), [Axios](../../shared/axios.md), [Error Handling](../engineering/error-handling.md), [Security](../engineering/security.md).

## Guardrails

### Do

- **Create one `createApi` per backend origin:** use `fetchBaseQuery` (or one [Axios](../../shared/axios.md) `baseQuery` forwarding `signal`), split feature endpoints via `api.injectEndpoints(...)`, and register `[api.reducerPath]: api.reducer` plus `getDefaultMiddleware().concat(api.middleware)`.
- **Validate untrusted payloads with [Zod](../../shared/zod.md) at the boundary:** on `@reduxjs/toolkit >= 2.7.0` with Zod v4+ (Standard Schema), use `responseSchema` + `catchSchemaFailure` returning a sanitized error, or `safeParse` in `transformResponse` / custom `baseQuery`.
- **Model granular `tagTypes`, `providesTags`, and `invalidatesTags`:** combine item tags (`{ type, id }`) with list tags (`{ type, id: 'LIST' }`) so mutations invalidate or patch (`api.util.updateQueryData`) all affected views.
- **Gate conditional reads and narrow subscriptions:** pass `accountId || skipToken` from `@reduxjs/toolkit/query/react` (or `{ skip: !id }`) to keep hooks unconditional and non-empty-guarded; use `selectFromResult` to subscribe to narrow slices without extra renders.
- **Configure lifecycle listeners and cache retention intentionally:** call `setupListeners(store.dispatch)` when enabling `refetchOnFocus`/`refetchOnReconnect`, set `keepUnusedDataFor` deliberately, and reserve `usePrefetch` for profiled navigation waterfalls.
- **Guard mutations and render explicit async states:** block duplicate submits via `mutationState.isLoading`, keep non-idempotent mutations unretried without stacking retries, unwrap via `.unwrap()` in `try/catch`, prefer boolean flags (`isLoading`, `isFetching`, `isSuccess`, `isError`, `isUninitialized`) over `result.status` in UI, keep stale `data` visible on background errors (`isError && data === undefined` before full error UI), and sanitize surfaced errors ([Error Handling](../engineering/error-handling.md)).
- **Make optimistic updates reversible and reset on logout:** in `onQueryStarted`, capture `patch = dispatch(api.util.updateQueryData(...))`, `await queryFulfilled`, and call `patch.undo()` in `catch`; on logout or account switch, clear auth state (or unmount protected routes) alongside `dispatch(api.util.resetApiState())` ([Security](../engineering/security.md)).

### Don't

- **Never import `@deprecated` `RootState` from `@reduxjs/toolkit/query`:** use your store's `RootState` from `makeStore()` or import `ApiRootState` ([TypeScript](../../shared/typescript.md)).
- **Never omit `api.middleware` from `configureStore`**—silently disables cache lifetimes, tag invalidation, polling, and focus/reconnect refetches.
- **Never copy RTK Query `data` into a manual Redux slice via `useEffect`**, or disguise failed queries / Zod schema failures as `[]` or mock defaults ([Error Handling](../engineering/error-handling.md#dont)).

## Minimal patterns

### `createApi`, `injectEndpoints`, Zod `responseSchema`, and `skipToken`

```ts
import { createApi, fetchBaseQuery, skipToken } from '@reduxjs/toolkit/query/react';
import { z } from 'zod';

export const InvoiceSchema = z.object({ id: z.string().min(1), customer: z.string().min(1) });
export type Invoice = z.infer<typeof InvoiceSchema>;

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Invoice'],
  catchSchemaFailure: () => ({ status: 'CUSTOM_ERROR' as const, error: 'Invalid server response.' }),
  endpoints: () => ({}),
});

export const billingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getInvoices: build.query<Invoice[], string>({
      query: (accountId) => `/accounts/${encodeURIComponent(accountId)}/invoices`,
      responseSchema: z.array(InvoiceSchema),
      providesTags: (res) =>
        res
          ? [...res.map(({ id }) => ({ type: 'Invoice' as const, id })), { type: 'Invoice', id: 'LIST' }]
          : [{ type: 'Invoice', id: 'LIST' }],
    }),
  }),
});

// Pass `accountId || skipToken` in components so null/undefined and "" never trigger a request.
export function useAccountInvoices(accountId: string | null | undefined) {
  return billingApi.useGetInvoicesQuery(accountId || skipToken);
}
```

## Verification and references

- Test loading, empty results, Zod `responseSchema` error surfacing (never coerced to `[]`), `skipToken` skipping, tag invalidation, optimistic rollback, and `resetApiState()` on logout; inspect subscriptions and tags in Redux DevTools.
- Docs: [RTK Query Overview](https://redux-toolkit.js.org/rtk-query/overview), [Automated Re-fetching & Tags](https://redux-toolkit.js.org/rtk-query/usage/automated-refetching), [Schema Validation](https://redux-toolkit.js.org/rtk-query/usage-with-typescript#schema-validation).
