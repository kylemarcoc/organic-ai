---
trigger: model_decision
description: "React guardrails: apply when planning, writing, or refactoring React components, custom hooks, local state/effects, memoization, refs, or Suspense boundaries."
---

# React Guardrails

## Scope and ownership

React owns component composition, pure UI rendering, local ephemeral interaction state (`useState`, `useReducer`), reusable stateful or external-sync behavior in `use*` custom hooks, DOM synchronization via effects, and declarative suspense boundaries. Adjacent domains belong to sibling guardrails: [Error Handling](../engineering/error-handling.md) (boundaries and recovery), [Performance](../engineering/performance.md) (splitting, CLS, profiling), [Architecture](../engineering/architecture.md) (barrels and module boundaries), [JavaScript](../../shared/javascript.md) (runtime ECMAScript and target compatibility), [TypeScript](../../shared/typescript.md) (strictness, narrowing, and deprecation lint), [Accessibility](../design/accessibility.md) (semantic controls), [Security](../engineering/security.md) (XSS/DOM sinks), [UI Craft](../design/ui-craft.md) (state anatomy and restraint), [Internationalization (i18n)](../design/i18n.md) (locale pinning, formatting, and RTL/IME hygiene), and state/form stores ([TanStack Query](tanstack-query.md) or [RTK Query](rtk-query.md), [Zustand](zustand.md) or [Redux Toolkit](redux-toolkit.md), [React Hook Form](react-hook-form.md)).

## Guardrails

### Do

- **Keep rendering pure and data immutable.** Compute derived values (filtered lists, totals, flags) directly during render from props and state.
- **Follow the Rules of Hooks strictly and pair React 19 `use()` with stable promises.** Call hooks unconditionally at the top level of components or `use*` custom hooks, keep `eslint-plugin-react-hooks` enabled, never construct a new `Promise` inside render when passing to `use(promise)` (unwrap cached, loader, or Server Component promises), and wrap async `use()` boundaries in `<Suspense>` + `<ErrorBoundary>`.
- **Extract focused `use*` custom hooks around one coherent stateful or external-sync behavior.** Reserve the `use*` prefix strictly for functions that call React hooks (keep pure non-hook helpers as plain `.ts` functions); remember custom hooks share stateful logic rather than state itself; prefer `useSyncExternalStore` (with a deterministic `getServerSnapshot` fallback for SSR) over manual `useState` + `useEffect` listeners when reading external browser or store state (`navigator.onLine`, `matchMedia`); keep effectful hooks resilient to inline caller callbacks (`useEffectEvent` in React 19.2+) without suppressing `react-hooks/exhaustive-deps`; return narrow state/handler contracts from `.ts` files rather than JSX; and verify non-trivial hook transitions with colocated `renderHook` or consumer component tests.
- **Put user-triggered side effects in event handlers.** Reserve `useEffect` strictly for synchronizing with external systems (subscriptions, timers, non-React DOM APIs), with complete dependency arrays and cleanup functions that pass `<StrictMode>` double-invocation; reserve `useLayoutEffect` strictly for synchronous pre-paint DOM layout measurements or mutations (never general side effects or unguarded SSR); and reset child state when an entity ID or prop changes by passing a React `key` (`<Editor key={item.id} />`) instead of syncing in `useEffect`.
- **Guard async effects and clean up effect resources.** For async `useEffect` work outside [TanStack Query](tanstack-query.md) (or optional [RTK Query](rtk-query.md)), guard against out-of-order responses with both `AbortController` and a cleanup `cancelled` flag; use functional `setState((prev) => ...)` under concurrent updates; and clean up WebSockets/`EventSource` plus general browser observers, timers, listeners, and object URLs per [Performance](../engineering/performance.md).
- **Keep state near consumers and preserve SSR hydration determinism:** lift state only when sibling coordination requires it, use lazy state initializers (`useState(() => computeInitial())`) for expensive startup work (such as reading `localStorage`), avoid nondeterministic (`Date.now()`, `Math.random()`) or browser-only (`typeof window`, `localStorage`, [unpinned locale/timezone](../design/i18n.md)) branching during initial SSR render, use `useId()` for unique accessible label/`aria-describedby` IDs, and use `useTransition` / `useDeferredValue` to keep typing/clicks responsive during heavy local filtering.
- **Use React 19 action hooks (`useActionState`, `useOptimistic`, `useFormStatus`) for lightweight action transitions** when not already owned by [React Hook Form](react-hook-form.md) or [TanStack Query](tanstack-query.md) / [RTK Query](rtk-query.md); call `useFormStatus()` only inside a descendant component rendered within `<form>` rather than the component that renders `<form>`.
- **Use stable domain identifiers as list `key`s** (`item.id`), and copy before sorting or mutating arrays (see [JavaScript](../../shared/javascript.md#do) for ES2023+ non-mutating methods and target fallbacks).
- **Pass `ref` as a standard prop in React 19+, keep refs out of render, and return cleanup functions from callback refs** (`ref={(node) => { ...; return () => cleanup(); }}`) when attaching imperative DOM observers; read or write `ref.current` only inside event handlers or effects (outside one-time lazy ref initialization), and reserve `useImperativeHandle` for narrow imperative DOM handles (such as focus or scroll).
- **Match installed `@types/react` major types and align React type packages:** keep `react`, `react-dom`, `@types/react`, and `@types/react-dom` major/minor versions aligned, and prefer `ChangeEvent`, `InputEvent`, `ChangeEventHandler`, `SubmitEvent`, `SubmitEventHandler`, `ComponentProps`, `ComponentRef`, and `RefObject` over deprecated `ElementRef`, `MutableRefObject`, `FormEvent`, and `FormEventHandler` (`@types/react` 19.2+).

### Don't

- **Never use legacy React 19+ runtime patterns or deprecated `@types/react` aliases when modern replacements exist:** avoid `forwardRef` (pass `ref` as a regular prop) and legacy class lifecycle or string-ref APIs (an isolated `ErrorBoundary` class wrapper in [Error Handling](../engineering/error-handling.md) is the sole exception), and enforce `@typescript-eslint/no-deprecated` per [TypeScript](../../shared/typescript.md).
- **Never define a component inside another component's render body or inside hooks**—it creates a new component identity every render, remounting the subtree and destroying input focus and local state.
- **Never write lifecycle-mimicking `useMount` / `useUnmount` / `useUpdateEffect` hooks** (which hide dependencies from `eslint-plugin-react-hooks` and fail `<StrictMode>` remounts), **fake hook-free `use*` utilities, or wide "god hooks"** that force unnecessary consumer re-renders.
- **Never mirror props or state into `useEffect` + `setState`**, or reset child state on prop changes in `useEffect` instead of keying the child.
- **Never use array indices as `key`s** on lists that can be filtered, reordered, inserted into, or deleted from.
- **Never read or write `ref.current` during render** (except one-time lazy ref initialization) or mutate props, state objects, or arrays in place (`items.push(...)` or `items.sort()` directly on state—copy first with `toSorted()` or `[...items]`).

## Minimal patterns

### Derive during render instead of syncing in `useEffect`

```tsx
// Bad: redundant state + effect sync
// const [visibleItems, setVisibleItems] = useState(items);
// useEffect(() => { setVisibleItems(items.filter(...)); }, [items, query]);

// Good: pure render derivation
interface TaskListProps {
  items: readonly { id: string; title: string; done: boolean }[];
  query: string;
}

export function TaskList({ items, query }: TaskListProps) {
  const normalized = query.trim().toLowerCase();
  const visibleItems = normalized
    ? items.filter((item) => item.title.toLowerCase().includes(normalized))
    : items;

  return (
    <ul>
      {visibleItems.map((item) => (
        <li key={item.id}>{item.title}</li>
      ))}
    </ul>
  );
}
```

### React 19 `ref` prop and 19.2+ event/component-prop types

```tsx
import type { ChangeEvent, ComponentProps, Ref, RefObject, SubmitEvent } from 'react';

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary';
};

interface FocusInputProps {
  ref?: Ref<HTMLInputElement>;
  label: string;
}

export function FocusInput({ ref, label }: FocusInputProps) {
  return (
    <label>
      <span>{label}</span>
      <input ref={ref} type="text" />
    </label>
  );
}

export function SearchBar({
  inputRef,
  onSearch,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onSearch: (query: string) => void;
}) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(inputRef.current?.value ?? '');
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.value === '') onSearch('');
  };

  return (
    <form onSubmit={handleSubmit}>
      <input ref={inputRef} onChange={handleChange} aria-label="Search" />
      <button type="submit">Go</button>
    </form>
  );
}

export type { ButtonProps };
```

### Focused custom hooks (`useSyncExternalStore` and `useEffectEvent`)

```ts
import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';

function subscribeOnline(onStoreChange: () => void) {
  window.addEventListener('online', onStoreChange);
  window.addEventListener('offline', onStoreChange);
  return () => {
    window.removeEventListener('online', onStoreChange);
    window.removeEventListener('offline', onStoreChange);
  };
}

export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true, // Deterministic SSR / hydration snapshot
  );
}

export function useWindowEscape(onEscape: () => void, enabled = true): void {
  const handleEscape = useEffectEvent(onEscape);

  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleEscape();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
}
```

### Guarded async `useEffect` with `AbortController` and `React.lazy` recovery

```tsx
import { lazy, Suspense, useEffect, useState } from 'react';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { AppError } from '../errors/appError';
import { parseMetricsPayload } from '../schemas/metricsSchema';

const HeavyChart = lazy(() => import('./HeavyChart'));

// Only for external async resources outside your query layer; use TanStack Query / RTK Query for standard server reads.
export function MetricsPanel({ endpoint }: { endpoint: string }) {
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function load() {
      setStatus('loading');
      try {
        const res = await fetch(endpoint, { signal: controller.signal });
        if (!res.ok) {
          throw new AppError('UNKNOWN', 'Unable to load metrics. Please try again.');
        }
        const payload: unknown = await res.json();
        const metrics = parseMetricsPayload(payload); // Boundary Zod safeParse -> AppError('VALIDATION') on mismatch
        if (!cancelled) {
          setTicks(metrics.ticks);
          setStatus('ready');
        }
      } catch (err) {
        if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
        if (!cancelled) setStatus('error');
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [endpoint]);

  if (status === 'error') return <p role="alert">Unable to load metrics.</p>;

  return (
    <ErrorBoundary resetKeys={[endpoint]}>
      <Suspense
        fallback={
          <div className="h-48 w-full animate-pulse rounded-sm bg-slate-100 motion-reduce:animate-none" />
        }
      >
        <HeavyChart refreshCount={ticks} />
      </Suspense>
    </ErrorBoundary>
  );
}
```

## Verification and references

- Run ESLint with `eslint-plugin-react-hooks` enabled and exercise UI interactions under `<StrictMode>` in development.
- Profile slow renders with React DevTools Profiler or `<Profiler>` before memoizing or virtualizing.
- Sibling references: [Architecture](../engineering/architecture.md), [Routing & URL State](../engineering/routing-and-url-state.md), [Security](../engineering/security.md), [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Testing](../engineering/testing.md), [Error Handling](../engineering/error-handling.md), [Internationalization (i18n)](../design/i18n.md), [JavaScript](../../shared/javascript.md), [TypeScript](../../shared/typescript.md), [TanStack Query](tanstack-query.md), [TanStack Virtual](tanstack-virtual.md), [Zustand](zustand.md), [React Hook Form](react-hook-form.md), [Redux Toolkit](redux-toolkit.md), [RTK Query](rtk-query.md).
- Maintainer docs: [Rules of React](https://react.dev/reference/rules), [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks), [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect), [React Compiler](https://react.dev/learn/react-compiler/introduction).
