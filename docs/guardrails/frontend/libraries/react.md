---
trigger: model_decision
description: "React guardrails: pure rendering, custom hooks, local state/effects, React 19 ref/use/actions, @types/react 19.2+, and Suspense."
---

# React Guardrails

## Scope and ownership

Owns component composition, pure rendering, local UI state (`useState`/`useReducer`), `use*` custom hooks, effect/DOM sync, refs, and `<Suspense>`.

Adjacent: [Architecture](../engineering/architecture.md), [Error Handling](../engineering/error-handling.md), [Performance](../engineering/performance.md), [TypeScript](../../shared/typescript.md), and [State and data ownership](../../README.md#state-and-data-ownership).

## Guardrails

### Do

- **Keep rendering pure and immutable.** Derive filtered lists, totals, and flags directly during render; copy before sorting/mutating arrays ([JavaScript](../../shared/javascript.md#do)).
- **Follow Rules of Hooks and pair React 19 `use()` with stable promises.** Call hooks unconditionally at top level with `eslint-plugin-react-hooks` enabled; never construct a fresh `Promise` during render for `use(promise)`, and wrap async `use()` boundaries in `<Suspense>` + `<ErrorBoundary>`.
- **Extract focused `use*` hooks for one coherent stateful/external-sync behavior:**
  - Reserve `use*` strictly for functions calling React hooks (hooks share logic, not state; return narrow state/handlers from `.ts`, never JSX).
  - Prefer `useSyncExternalStore` (with deterministic `getServerSnapshot` for SSR) over manual `useState`+`useEffect` subscriptions (`navigator.onLine`, `matchMedia`).
  - Use `useEffectEvent` (**React 19.2+**) to keep effects resilient to inline callbacks without suppressing `react-hooks/exhaustive-deps`.
  - Test non-trivial transitions via colocated `renderHook` or consumer component tests.
- **Put user-triggered side effects in event handlers.** Reserve `useEffect` for external system sync with complete deps and `<StrictMode>`-safe cleanup; reserve `useLayoutEffect` for synchronous pre-paint DOM measurements/mutations (never unguarded SSR); reset child state on entity/prop change via React `key` (`<Editor key={item.id} />`).
- **Guard non-query async effects and clean up resources.** For async `useEffect` outside [TanStack Query](tanstack-query.md) / [RTK Query](rtk-query.md), guard races with `AbortController` + `cancelled` flag, use functional `setState((prev) => ...)`, and clean up WebSockets, `EventSource`, observers, timers, listeners, and object URLs ([Performance](../engineering/performance.md)).
- **Keep state local and SSR hydration deterministic:** use lazy initializers (`useState(() => read())`), avoid nondeterministic (`Date.now()`, `Math.random()`) or browser-only (`typeof window`, `localStorage`, [unpinned locale/tz](../design/i18n.md)) initial SSR branches, use `useId()` for accessible IDs, and `useTransition`/`useDeferredValue` for heavy local filtering.
- **Use React 19 action hooks** (`useActionState`, `useOptimistic`, `useFormStatus`) for lightweight actions not owned by [React Hook Form](react-hook-form.md) or query layers; call `useFormStatus()` only inside a descendant of `<form>`.
- **Use stable domain IDs as list `key`s** (`item.id`), never indices on dynamic lists.
- **Use React 19 `ref` props and callback-ref cleanups:** accept `ref` as a regular prop, return cleanup functions from callback refs (`ref={(el) => { ...; return () => cleanup(); }}`), touch `ref.current` only in handlers/effects (outside one-time lazy init), and keep `useImperativeHandle` minimal (focus/scroll).
- **Align `react`/`react-dom`/`@types/react`/`@types/react-dom` versions:** on **`@types/react` 19.2+**, prefer `ChangeEvent`, `InputEvent`, `ChangeEventHandler`, `SubmitEvent`, `SubmitEventHandler`, `ComponentProps`, `ComponentRef`, and `RefObject` over deprecated `ElementRef`, `MutableRefObject`, `FormEvent`, and `FormEventHandler`.

### Don't

- **Never use legacy `forwardRef`, string refs, or class lifecycles in React 19+** (an isolated `ErrorBoundary` class in [Error Handling](../engineering/error-handling.md) is the sole exception); enforce `@typescript-eslint/no-deprecated` ([TypeScript](../../shared/typescript.md)).
- **Never define a component inside another component's render body or hooks** (destroys identity, state, and focus every render).
- **Never write lifecycle-mimicking `useMount`/`useUnmount`/`useUpdateEffect` hooks** (hide deps, break `<StrictMode>`), fake hook-free `use*` helpers, or wide "god hooks".
- **Never mirror props/state via `useEffect` + `setState`**, or mutate props/state arrays/objects in place.

## Minimal patterns

### React 19 `ref` prop, 19.2+ event types, `useSyncExternalStore`, and `useEffectEvent`

```tsx
// FocusInput.tsx
import type { ComponentProps, Ref } from 'react';

export type ButtonProps = ComponentProps<'button'> & { variant?: 'primary' | 'secondary' };

export function FocusInput({ ref, label }: { ref?: Ref<HTMLInputElement>; label: string }) {
  return <label><span>{label}</span><input ref={ref} type="text" /></label>;
}
```

```ts
// searchHandlers.ts / useBrowserHooks.ts (keep non-component helpers and hooks in .ts)
import { useEffect, useEffectEvent, useSyncExternalStore, type SubmitEvent } from 'react';

// React 19.2+ SubmitEvent (use FormEvent on @types/react < 19.2)
export function handleSearchSubmit(event: SubmitEvent<HTMLFormElement>, onSearch: (q: string) => void) {
  event.preventDefault();
  const q = new FormData(event.currentTarget).get('q');
  onSearch(typeof q === 'string' ? q : '');
}

const subscribeOnline = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => { window.removeEventListener('online', cb); window.removeEventListener('offline', cb); };
};
export const useOnlineStatus = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

// React 19.2+ useEffectEvent keeps listener stable without suppressing exhaustive-deps
export function useWindowEscape(onEscape: () => void, enabled = true): void {
  const handleEscape = useEffectEvent(onEscape);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleEscape(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
```

### Guarded non-query async effect

```ts
useEffect(() => {
  const controller = new AbortController();
  let cancelled = false;
  fetch(endpoint, { signal: controller.signal })
    .then((res) => { if (!res.ok) throw new Error('Request failed'); return res.json(); })
    .then((data: unknown) => { if (!cancelled) setMetrics(parseMetrics(data)); })
    .catch((err) => {
      if (controller.signal.aborted || ((err instanceof DOMException || err instanceof Error) && err.name === 'AbortError')) return;
      if (!cancelled) setError('Unable to load metrics.');
    });
  return () => { cancelled = true; controller.abort(); };
}, [endpoint]);
```

## Verification and references

- Run ESLint with `eslint-plugin-react-hooks`, test under `<StrictMode>`, and profile with React DevTools Profiler before memoizing or virtualizing.
- Docs: [Rules of React](https://react.dev/reference/rules), [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect), [React Compiler](https://react.dev/learn/react-compiler/introduction).
