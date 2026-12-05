---
trigger: model_decision
description: "Zustand v5+ guardrails: shared client-only UI/session stores, atomic selectors, useShallow, persist hardening, sign-out resets, and SSR isolation."
---

# Zustand Guardrails

## Scope and ownership

Zustand (`zustand` v5+) owns **shared client-only UI and session coordination** across independent routes or components. Never duplicate server caches, URL state, or active form drafts ([State and data ownership](../../README.md#state-and-data-ownership)).

Adjacent: [Redux Toolkit](redux-toolkit.md) (alternative), [TanStack Query](tanstack-query.md), [Routing & URL State](../engineering/routing-and-url-state.md), [React Hook Form](react-hook-form.md), [Security](../engineering/security.md).

## Guardrails

### Do

- **Select exact slices:** subscribe with atomic selectors (`useUiStore((s) => s.sidebarOpen)`); read fresh state imperatively in handlers or interceptors via `useUiStore.getState()`.
- **Wrap multi-field object or tuple selectors with `useShallow`:** import from `'zustand/react/shallow'`—in Zustand v5 (`useSyncExternalStore`), un-shallowed selectors returning new object/tuple references cause infinite render loops and needless re-renders.
- **Keep updates immutable and co-located:** update via `set((state) => ...)` and co-locate actions alongside the state they mutate.
- **Harden `persist` middleware:** pass `partialize` for explicit non-sensitive keys only ([Security](../engineering/security.md#guardrails)), define `version` + `migrate`, and guard SSR hydration (`skipHydration` or hydration check).
- **Reset on sign-out or account switch:** expose an explicit `reset()` action for user/session slices and call `useStore.persist.clearStorage()` when `persist` is enabled ([Security](../engineering/security.md)).
- **Isolate SSR stores per request:** create stores via `createStore` + React Context and read them with `useStore(store, selector)` instead of module-level singletons.

### Don't

- **Never use Zustand v4 equality-fn APIs on v5:** avoid removed `create(fn, shallow)` second arguments and legacy `'zustand/shallow'` default imports; use `useShallow` from `'zustand/react/shallow'` (or `createWithEqualityFn` from `'zustand/traditional'` only for custom comparators).
- **Never call `useStore()` without a selector**—subscribes the component to every state change.
- **Never mirror TanStack Query or URL state into Zustand** (`useEffect(() => setUser(query.data), ...)`); see [State and data ownership](../../README.md#state-and-data-ownership).

## Minimal patterns

### Atomic selectors, `useShallow`, and resettable typed store

```tsx
import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

interface UiState {
  sidebarOpen: boolean;
  density: 'comfortable' | 'compact';
  toggleSidebar: () => void;
  setDensity: (density: UiState['density']) => void;
  reset: () => void;
}

const initialState = { sidebarOpen: true, density: 'comfortable' as const };

export const useUiStore = create<UiState>()((set) => ({
  ...initialState,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setDensity: (density) => set({ density }),
  reset: () => set(initialState),
}));

export function LayoutToolbar() {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const { density, toggleSidebar } = useUiStore(
    useShallow((s) => ({ density: s.density, toggleSidebar: s.toggleSidebar })),
  );

  return (
    <button type="button" onClick={toggleSidebar} aria-expanded={sidebarOpen}>
      Density: {density}
    </button>
  );
}
```

## Verification and references

- Test store transitions, sign-out resets, selector render isolation, and (in SSR) cross-request user isolation.
- Docs: [Zustand Documentation](https://zustand.docs.pmnd.rs/), [Prevent rerenders with useShallow](https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow).
