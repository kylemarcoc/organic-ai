---
trigger: model_decision
description: "TanStack Query v5+ guardrails: QueryClient isolation, key factories, skipToken/queryOptions, signal cancellation, mutations, error states, and logout resets."
---

# TanStack Query Guardrails

## Scope and ownership

TanStack Query (`@tanstack/react-query` v5+) owns **remote server reads, cache keys, freshness rules, background sync, and mutation cache updates**. Keep route-loader preloading in the active router, form drafts in [React Hook Form](react-hook-form.md), and client UI state in [Zustand](zustand.md) ([State and data ownership](../../README.md#state-and-data-ownership)).

Adjacent: [RTK Query](rtk-query.md) (alternative), [Axios](../../shared/axios.md), [Error Handling](../engineering/error-handling.md), [React Router](react-router.md), [TanStack Router](tanstack-router.md), [Security](../engineering/security.md).

## Guardrails

### Do

- **Instantiate `QueryClient` stably by rendering model:** use a module singleton in client-only SPAs, or `useState(() => new QueryClient())` in traditional SSR or component-scoped providers (with `<Suspense>` above any suspending child).
- **Use an `isServer` `getQueryClient()` helper in streaming SSR / RSC:** create a new client per server request and a lazy browser singleton so suspending initial renders never share or drop state.
- **Centralize structured query keys:** define key factories (`profileKeys.detail(userId)`) in feature `queries/` modules containing all serializable, non-sensitive inputs (ID, tenant/user scope, filters, pagination).
- **Use `skipToken` (v5.28+) for conditional and dependent queries:** pass `queryFn: userId ? ({ signal }) => fetchProfile(userId, { signal }) : skipToken`; reserve `enabled: false` only for imperative `refetch()` flows (`refetch()` on `skipToken` throws `Missing queryFn`).
- **Guard `skipToken` and `useSuspenseQuery` boundaries cleanly:** check missing parameters before loading UI (`skipToken` keeps `isPending === true` while `fetchStatus === 'idle'`, `isLoading === false`); gate `useSuspenseQuery` in a parent component since it rejects `skipToken` and `enabled`.
- **Forward `queryFn`'s `signal` (`AbortSignal`)** to `fetch` or [Axios](../../shared/axios.md) so unmounted queries and superseded filters cancel cleanly.
- **Avoid waterfalls and list jank:** use `placeholderData: keepPreviousData` (checking `isPlaceholderData` on pagination controls), stable `select` functions, and `useQueries` (`combine`) / `useSuspenseQueries` / `infiniteQueryOptions` (**v5.18+**) instead of serial loops.
- **Keep one retry owner and handle `mutate` vs. `mutateAsync`:** configure `retry` without stacking transport retries ([Error Handling](../engineering/error-handling.md#dont)), keep non-idempotent mutations at `retry: false`, guard concurrent submits via `mutation.isPending`, prefer `mutate` in click handlers, and wrap `mutateAsync` in `try/catch`.
- **Update affected caches and keep stale data visible:** invalidate or update impacted queries on mutation `onSuccess`; on background refresh errors (`data !== undefined && isError`), keep stale data visible with an error/retry banner ([Error Handling](../engineering/error-handling.md#do)).
- **Handle optimistic updates and logout resets completely:** cancel outgoing queries, snapshot in `onMutate`, roll back in `onError`, and re-sync in `onSettled`; on logout or account switch, call `queryClient.clear()` and unmount/disable protected observers ([Security](../engineering/security.md)).

### Don't

- **Never call `new QueryClient()` directly inside a component render body** (wipes the cache on every re-render).
- **Never use deprecated or removed TanStack Query v4 APIs on v5+:** use object syntax `useQuery({ queryKey, queryFn })`, `queryOptions(...)`, and `placeholderData: keepPreviousData` instead of positional `useQuery(key, fn)`, removed `keepPreviousData: true`, or removed query `onSuccess`/`onError`/`onSettled` callbacks; replace `@deprecated` `isInitialLoading` with `isLoading` and `isCancelledError(err)` with `err instanceof CancelledError`.
- **Never use `enabled: Boolean(id)` with `id!` assertions or `id ?? ''` placeholder keys** when `skipToken` narrows the parameter safely.
- **Never put secrets or non-serializable values** (functions, class instances) inside `queryKey`.
- **Never show false error UI for aborted requests**—TanStack Query suppresses standard `AbortError`/`CanceledError` tied to `signal` (guard `axios.isCancel(query.error)` if custom wrappers wrap cancellations).
- **Never mirror `query.data` into `useState` or Zustand**—consume `query.data` directly (only seed form drafts explicitly).

## Minimal patterns

### Key factory, `queryOptions` with `skipToken` + `signal`, and scoped invalidation

```ts
import { queryOptions, skipToken, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchProfile, updateProfile } from '../api/profileApi';
import type { ProfileFormValues } from '../schemas/profileSchema';

export const profileKeys = {
  all: ['profile'] as const,
  detail: (userId: string | undefined) => [...profileKeys.all, 'detail', userId ?? null] as const,
};

export const profileQueryOptions = (userId: string | undefined) =>
  queryOptions({
    queryKey: profileKeys.detail(userId),
    queryFn: userId ? ({ signal }) => fetchProfile(userId, { signal }) : skipToken,
    staleTime: 60_000,
  });

export function useUpdateProfile(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: (input: ProfileFormValues) => updateProfile(userId, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileKeys.detail(userId), updated);
      return queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
  });
}
```

### Order query render states without hiding stale data

```tsx
import { useQuery } from '@tanstack/react-query';
import { AppError } from '../errors/appError';
import { profileQueryOptions } from '../queries/profileQueries';

export function ProfilePanel({ userId }: { userId: string | undefined }) {
  const { data, error, isError, isLoading } = useQuery(profileQueryOptions(userId));
  if (!userId) return <p>Select a profile to view.</p>; // check before isPending (`skipToken`)

  const message = error instanceof AppError ? error.message : 'Unable to load profile.';
  if (isLoading) return <p role="status">Loading...</p>;
  if (isError && data === undefined) return <p role="alert">{message}</p>;
  if (!data) return <p>No profile found.</p>;

  return (
    <>
      {isError && <p role="alert">Background refresh failed: {message}</p>}
      <ProfileView profile={data} />
    </>
  );
}
```

## Verification and references

- Test loading, empty results, background refresh error recovery (stale data preserved), and post-mutation invalidation; inspect waterfalls and observers in Chrome DevTools Network and TanStack Query Devtools.
- Docs: [Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys), [Disabling Queries (`skipToken`)](https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries#typesafe-disabling-of-queries-using-skiptoken), [Advanced SSR](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr).
