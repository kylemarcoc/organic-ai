# RTK Query Guardrails

## Scope and ownership

RTK Query (`@reduxjs/toolkit/query/react`) is an **optional alternative to [TanStack Query](tanstack-query.md)** when using [Redux Toolkit](redux-toolkit.md) for **remote server reads, normalized cache entries, tag-based invalidation, request deduplication, polling/subscriptions, and mutation cache updates**. Keep shared client-only UI state in [Redux Toolkit slices](redux-toolkit.md) and unsaved form drafts in [React Hook Form](react-hook-form.md). Do not run both TanStack Query and RTK Query for the same backend domain outside an explicit migration boundary.

## Guardrails

### Do

- **Create one base API slice per backend origin** (`createApi` with `fetchBaseQuery` or a single custom [Axios](../framework-agnostic/axios.md) `baseQuery` that forwards `signal`), split feature endpoints via `api.injectEndpoints(...)`, and register **both** `[api.reducerPath]: api.reducer` and `getDefaultMiddleware().concat(api.middleware)` in `configureStore`.
- **Validate untrusted API payloads with [Zod](../framework-agnostic/zod.md) at the endpoint boundary.** On `@reduxjs/toolkit >= 2.7.0` with a Standard Schema validator (Zod v4+), use `responseSchema` (with `catchSchemaFailure` returning a sanitized error) or validate via `safeParse` inside `transformResponse` / a custom `baseQuery`.
- **Model granular `tagTypes`, `providesTags`, and `invalidatesTags`** (combining per-item `{ type: 'Invoice', id }` tags with `{ type: 'Invoice', id: 'LIST' }`) so mutations invalidate or patch (`api.util.updateQueryData`) every affected list and detail query.
- **Use `skipToken` from `@reduxjs/toolkit/query/react`** (or `{ skip: !id }`) for conditional reads so hooks stay unconditional and strictly typed without unsafe casts; use `selectFromResult` when a component only needs a narrow slice or single record from a cached response so unrelated updates do not trigger re-renders.
- **Configure lifecycle listeners and cache retention intentionally:** call `setupListeners(store.dispatch)` whenever enabling `refetchOnFocus` or `refetchOnReconnect` (otherwise those flags remain silently inactive), set `keepUnusedDataFor` deliberately, and use `usePrefetch` only when profiling justifies eliminating navigation waterfalls.
- **Guard concurrent mutations and handle errors honestly:** disable/guard duplicate submits via `mutationState.isLoading`, keep non-idempotent mutations unretried (avoid stacking retry wrappers over retryable base queries), and unwrap mutation calls with `.unwrap()` inside `try/catch` to map sanitized errors.
- **Render explicit loading, empty, error, and retry (`refetch`) states** using boolean flags (`isLoading`, `isFetching`, `isError`, `isSuccess`), keep visible stale `data` intact on background refresh failure (`isError && data === undefined` before full-screen error UI), and sanitize surfaced error messages ([Error Handling](../foundations/error-handling.md)).
- **Clear the entire RTK Query cache on logout or account switch** via `dispatch(api.util.resetApiState())` alongside clearing auth/account state (or unmounting authenticated routes) so mounted query hooks do not immediately re-fetch the cleared endpoint ([React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).
- **Make optimistic updates reversible:** inside `onQueryStarted`, capture `const patch = dispatch(api.util.updateQueryData(...))`, await `queryFulfilled`, and call `patch.undo()` inside `catch`.

### Don't

- **Never use `@deprecated` RTK Query exports or properties:** avoid importing `@deprecated` `RootState` from `@reduxjs/toolkit/query` (use your store's `RootState` from `makeStore()` or import `ApiRootState` from `@reduxjs/toolkit/query`), and avoid reading `@deprecated` `result.status` (`QueryStatus`) in UI components—use `isLoading`, `isFetching`, `isSuccess`, `isError`, and `isUninitialized` instead ([TypeScript](../framework-agnostic/typescript.md)).
- **Never omit `api.middleware` from `configureStore`**—omitting it silently disables caching lifetimes, tag invalidation, polling, and refetch-on-focus/reconnect behavior.
- **Never create multiple separate `createApi` instances for the same backend origin**—split endpoints with `injectEndpoints` so tags invalidate cleanly across features.
- **Never copy RTK Query `data` into a manual Redux slice via `useEffect`**—consume query hooks or endpoint selectors directly.
- **Never swallow failed queries or mutations** or disguise an API or Zod schema failure as an empty list or mock defaults ([Error Handling](../foundations/error-handling.md)).

## Minimal patterns

### Base API slice with Zod v4 `responseSchema`, tag invalidation, and `skipToken`

```ts
import { configureStore } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery, skipToken } from '@reduxjs/toolkit/query/react';
import { z } from 'zod';

export const InvoiceSchema = z.object({
  id: z.string().min(1),
  customer: z.string().min(1),
  amountCents: z.number().int().nonnegative(),
});

export const InvoiceListSchema = z.array(InvoiceSchema);
export type Invoice = z.infer<typeof InvoiceSchema>;

export const billingApi = createApi({
  reducerPath: 'billingApi',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Invoice'],
  catchSchemaFailure: () => ({
    status: 'CUSTOM_ERROR' as const,
    error: 'Invalid server response.',
  }),
  endpoints: (build) => ({
    getInvoices: build.query<Invoice[], string>({
      query: (accountId) => `/accounts/${encodeURIComponent(accountId)}/invoices`,
      responseSchema: InvoiceListSchema,
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Invoice' as const, id })),
              { type: 'Invoice', id: 'LIST' },
            ]
          : [{ type: 'Invoice', id: 'LIST' }],
    }),
    createInvoice: build.mutation<Invoice, { accountId: string; customer: string; amountCents: number }>({
      query: ({ accountId, ...body }) => ({
        url: `/accounts/${encodeURIComponent(accountId)}/invoices`,
        method: 'POST',
        body,
      }),
      responseSchema: InvoiceSchema,
      invalidatesTags: [{ type: 'Invoice', id: 'LIST' }],
    }),
  }),
});

export const { useGetInvoicesQuery, useCreateInvoiceMutation } = billingApi;
export { skipToken };

export function makeBillingStore() {
  return configureStore({
    reducer: {
      [billingApi.reducerPath]: billingApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(billingApi.middleware),
  });
}
```

### Component state ordering, sanitized error surfacing, and logout cache reset

```tsx
import { billingApi, skipToken, useGetInvoicesQuery } from '../api/billingApi';
import { useAppDispatch } from '../store/hooks';

function formatSafeApiError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    if (error.status === 'CUSTOM_ERROR' && 'error' in error && typeof error.error === 'string') {
      return error.error;
    }
    if (error.status === 404) return 'Account invoices were not found.';
  }
  return 'Unable to load invoices. Please try again.';
}

export function AccountInvoices({
  accountId,
  onClearSession,
}: {
  accountId: string | null;
  onClearSession: () => void;
}) {
  const dispatch = useAppDispatch();
  const query = useGetInvoicesQuery(accountId ?? skipToken);

  if (!accountId) return <p>Select an account to view invoices.</p>;
  if (query.isLoading) return <p role="status">Loading invoices...</p>;
  if (query.isError && query.data === undefined) {
    return (
      <div role="alert">
        <p>{formatSafeApiError(query.error)}</p>
        <button type="button" onClick={() => void query.refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const invoices = query.data ?? [];
  return (
    <section>
      {query.isError && (
        <p role="alert">Background refresh failed: {formatSafeApiError(query.error)}</p>
      )}
      {invoices.length === 0 ? (
        <p>No invoices yet.</p>
      ) : (
        <ul>
          {invoices.map((inv) => (
            <li key={inv.id}>{inv.customer}</li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => {
          // Clear auth/account state alongside resetting the API cache so mounted
          // hooks switch to skipToken (or unmount) instead of re-fetching.
          onClearSession();
          dispatch(billingApi.util.resetApiState());
        }}
      >
        Sign out
      </button>
    </section>
  );
}
```

## Verification and references

- Test initial loading, empty results, Zod `responseSchema` failure surfacing (never silently coerced to `[]`), `skipToken` skipping, tag invalidation after mutations, optimistic update rollback, and `dispatch(api.util.resetApiState())` on logout.
- Inspect cache entries, subscriptions, and tag lifecycles with Redux DevTools and Chrome DevTools Network.
- Skill and sibling references: [Error Handling](../foundations/error-handling.md), [Security](../foundations/security.md), [Testing](../foundations/testing.md), [Redux Toolkit](redux-toolkit.md), [TanStack Query](tanstack-query.md), [React Hook Form](react-hook-form.md), [Zod](../framework-agnostic/zod.md), [Axios](../framework-agnostic/axios.md), [TypeScript](../framework-agnostic/typescript.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md), [Web Vitals and profiling](../../../.agents/skills/react-web-performance/references/measurement.md).
- Maintainer docs: [RTK Query overview](https://redux-toolkit.js.org/rtk-query/overview), [Automated re-fetching & tags](https://redux-toolkit.js.org/rtk-query/usage/automated-refetching), [Schema validation](https://redux-toolkit.js.org/rtk-query/usage-with-typescript#schema-validation), [Conditional fetching with skipToken](https://redux-toolkit.js.org/rtk-query/usage/conditional-fetching).
