# TanStack Query Guardrails

## Scope and ownership

TanStack Query (`@tanstack/react-query`) owns **remote server reads, cache keys, freshness/stale rules, background synchronization, and mutation-driven cache updates**. For alternative store-coupled API caching see [RTK Query](rtk-query.md); keep unsaved form drafts in [React Hook Form](react-hook-form.md) and shared client-only state in [Zustand](zustand.md).

## Guardrails

### Do

- **Instantiate `QueryClient` stably for your rendering model:** use a module-level singleton (`const queryClient = new QueryClient()`) for client-only SPAs, `useState(() => new QueryClient())` for traditional SSR or component-scoped providers (provided any suspending child sits under a `<Suspense>` boundary), and an `isServer`-based `getQueryClient()` helper (new client per server request, lazy browser singleton) for streaming SSR / React Server Components (e.g., Next.js App Router) where an initial render may suspend—never construct `new QueryClient()` directly inside a render body.
- **Centralize structured query keys** in feature `queries/` modules (`profileKeys.detail(userId)`), including every serializable, non-sensitive input that identifies the result (resource ID, tenant/user scope, filters, pagination).
- **Use `skipToken` (v5+) for type-safe conditional and dependent queries.** Pass `queryFn: userId ? ({ signal }) => fetchProfile(userId, { signal }) : skipToken` (imported from `@tanstack/react-query`) instead of `enabled: Boolean(userId)` with unsafe `userId!` non-null assertions or `''` fallbacks; reserve `enabled: false` for queries that need imperative `refetch()` triggering (calling `refetch()` on a `skipToken`-disabled query throws `Missing queryFn`). Remember that disabled `skipToken` queries remain `isPending === true` while `fetchStatus === 'idle'` (check missing parameters first or use `isLoading`), and `useSuspenseQuery` does not accept `skipToken` or `enabled`—gate conditional rendering in a parent component.
- **Forward `queryFn`'s `signal` (`AbortSignal`) to Axios** so unmounted queries and superseded filter requests cancel cleanly.
- **Keep lists smooth and avoid waterfalls:** use `placeholderData: keepPreviousData` (checking `isPlaceholderData` on pagination buttons) for paginated/filtered queries, `select` (with stable functions) to subscribe components only to the derived slice they render, and `useQueries` (`combine`) / `useSuspenseQueries` / `infiniteQueryOptions` (v5+) instead of serial request loops.
- **Use one retry owner and handle `mutate` vs `mutateAsync` intentionally.** Configure `retry` intentionally on TanStack Query (or at the transport layer, never silently stacked in both) and keep non-idempotent mutations at `retry: false` unless idempotency is guaranteed; guard concurrent writes with `mutation.isPending`, prefer `mutate` for fire-and-forget click handlers, and always wrap `mutateAsync` in `try/catch` to avoid unhandled promise rejections.
- **Invalidate or update all affected queries on mutation `onSuccess`** (detail views, list views, and derived summaries).
- **Preserve visible stale data on background refresh failures** while surfacing an error/retry affordance (`data !== undefined` + `isError`), and handle initial loading, empty, and sanitized error states explicitly ([Error Handling](../foundations/error-handling.md)).
- **Clear or reset the `QueryClient` cache on logout or account switch:** call `queryClient.clear()` and unmount or disable protected query observers (e.g., via auth state / `skipToken`) so cached records never leak across sessions or immediately re-fetch as unauthenticated ([Security](../foundations/security.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).
- **Handle optimistic updates completely when used:** cancel outgoing queries, snapshot previous cache values in `onMutate`, roll back in `onError`, and re-sync in `onSettled`.

### Don't

- **Never use deprecated or removed TanStack Query v4 APIs on v5+:** use object syntax `useQuery({ queryKey, queryFn })`, `queryOptions(...)`, and `placeholderData: keepPreviousData` instead of positional `useQuery(key, fn)`, removed `keepPreviousData: true`, or removed query-level `onSuccess`/`onError`/`onSettled` callbacks; replace `@deprecated` `isInitialLoading` with `isLoading` and `isCancelledError(err)` with `err instanceof CancelledError`.
- **Never construct `new QueryClient()` directly inside a component render body**—recreating it wipes the cache on every render. Avoid `useState(() => new QueryClient())` in SSR/streaming providers if children can suspend on the initial render without a `<Suspense>` boundary below the provider (React discards the client and cache if the initial render suspends); use the `isServer`-based `getQueryClient()` pattern instead.
- **Never rely on `enabled: Boolean(id)` paired with `id!` non-null assertions or placeholder `id ?? ''` values** when `skipToken` narrows the parameter safely at compile time.
- **Never put sensitive secrets or non-serializable objects (functions, class instances) inside `queryKey`.**
- **Never swallow or display false error UI for aborted requests** when `signal` cancels an in-flight read—TanStack Query suppresses standard `AbortError`/`CanceledError` rejections tied to `signal`, and UI error checks can additionally guard `axios.isCancel(query.error)` when custom wrappers wrap cancellations.
- **Never copy `query.data` into `useState` or Zustand** just to read it—consume `query.data` directly (only initialize a form draft explicitly when editing).

## Minimal patterns

### Key factory, `queryOptions` with `skipToken` + `signal`, and scoped invalidation

```ts
import { queryOptions, skipToken, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchProfile, updateProfile } from '../api/profileApi';
import type { ProfileFormValues } from '../schemas/profileSchema';

export const profileKeys = {
  all: ['profile'] as const,
  detail: (userId: string | undefined) => [...profileKeys.all, 'detail', userId ?? 'anonymous'] as const,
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
  const profileQuery = useQuery(profileQueryOptions(userId));

  // Guard missing params before loading checks: `skipToken` keeps `isPending` true while `fetchStatus === 'idle'`.
  if (!userId) return <p>Select a profile to view.</p>;

  // Only surface sanitized domain error messages (never raw Error.message if unnormalized).
  const errorMessage =
    profileQuery.error instanceof AppError
      ? profileQuery.error.message
      : 'Unable to load profile. Please try again.';

  if (profileQuery.isLoading) return <p role="status">Loading...</p>;
  if (profileQuery.isError && profileQuery.data === undefined) {
    return <p role="alert">{errorMessage}</p>;
  }
  if (!profileQuery.data) return <p>No profile found.</p>;

  return (
    <>
      {profileQuery.isError && (
        <p role="alert">Background refresh failed: {errorMessage}</p>
      )}
      <ProfileView profile={profileQuery.data} />
    </>
  );
}
```

## Verification and references

- Test initial loading, empty results, background refresh error recovery (stale data stays visible), and cross-view cache updates after a mutation.
- Inspect request waterfalls and cache observers with Chrome DevTools Network and TanStack Query Devtools ([Web Vitals and profiling](../../../.agents/skills/react-web-performance/references/measurement.md)).
- Skill and sibling references: [Testing](../foundations/testing.md), [Error Handling](../foundations/error-handling.md), [Security](../foundations/security.md), [Axios](../framework-agnostic/axios.md), [RTK Query](rtk-query.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios), [Project architecture](../../../.agents/skills/react-web-engineering/references/project-architecture.md).
- Maintainer docs: [Query keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys), [Disabling queries (`skipToken`)](https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries#typesafe-disabling-of-queries-using-skiptoken), [Query cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation), [Invalidations from mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations), [Advanced Server Rendering](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr), [`stable-query-client` ESLint rule](https://tanstack.com/query/latest/docs/eslint/stable-query-client).
