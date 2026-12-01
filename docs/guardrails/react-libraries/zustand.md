# Zustand Guardrails

## Scope and ownership

Zustand owns **shared client-only UI and session coordination** accessed by independent routes or components (such as sidebar state, active workspace selection, or multi-step client preferences); for alternative reducer-based workflows see [Redux Toolkit](redux-toolkit.md). It must **not** duplicate remote server caches ([TanStack Query](tanstack-query.md) or optional [RTK Query](rtk-query.md); see [State and data ownership](../README.md#state-and-data-ownership)), shareable URL state ([Routing & URL State](../foundations/routing-and-url-state.md)), or active form drafts ([React Hook Form](react-hook-form.md)).

## Guardrails

### Do

- **Subscribe to the exact slice a component needs** using atomic selectors (`useUiStore((s) => s.sidebarOpen)`), and read fresh state imperatively inside event handlers or Axios interceptors via `useUiStore.getState()` rather than subscribing components to values they only read on click.
- **Wrap multi-field object or tuple selectors with `useShallow`** from `zustand/react/shallow` so unrelated store changes do not trigger re-renders.
- **Keep store updates immutable** via `set((state) => ...)` and co-locate store actions alongside the state they mutate.
- **Harden `persist` middleware when used:** pass `partialize` so only explicit non-sensitive keys (never functions or ephemeral/private fields) write to storage per [Security](../foundations/security.md#guardrails), declare explicit `version` + `migrate` handlers, and handle SSR hydration safely (`skipHydration` or a hydration check).
- **Expose an explicit reset action and clear persisted slices on sign-out:** reset user/session-scoped store slices and call `useStore.persist.clearStorage()` (when `persist` is enabled) on logout or account switch ([Security](../foundations/security.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).
- **Isolate stores per request in SSR apps** by creating store instances with `createStore` + React Context rather than sharing a module-level singleton across requests.

### Don't

- **Never use Zustand v4's legacy equality-fn patterns on v5:** avoid passing a second `equalityFn` argument like `create(fn, shallow)` (removed in v5) or legacy default imports (`import shallow from 'zustand/shallow'`); import `useShallow` from `'zustand/react/shallow'` (and use `createWithEqualityFn` from `'zustand/traditional'` only when a custom comparator is genuinely required).
- **Never call `useStore()` with no selector**—it subscribes the component to every state change in the store.
- **Never mirror TanStack Query responses into Zustand** (`useEffect(() => setUser(query.data), [query.data])`); let TanStack Query own server state.
- **Never return a newly allocated object `{ a: s.a, b: s.b }` from a selector without `useShallow`**—it creates a new reference on every update and causes extra renders or infinite loops.

## Minimal patterns

### Atomic selectors, `useShallow`, and resettable typed store

```ts
import { create } from 'zustand';

interface UiState {
  sidebarOpen: boolean;
  density: 'comfortable' | 'compact';
  toggleSidebar: () => void;
  setDensity: (density: UiState['density']) => void;
  reset: () => void;
}

const initialState = {
  sidebarOpen: true,
  density: 'comfortable' as const,
};

export const useUiStore = create<UiState>()((set) => ({
  ...initialState,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setDensity: (density) => set({ density }),
  reset: () => set(initialState),
}));
```

```tsx
import { useShallow } from 'zustand/react/shallow';
import { useUiStore } from '../stores/uiStore';

export function LayoutToolbar() {
  // Single primitive: atomic selector
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);

  // Multiple values/actions: wrap with useShallow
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

- Test store state transitions, reset behavior on sign-out, and selector render isolation (verifying unrelated updates do not re-render consumers).
- In SSR setups, verify concurrent requests with different users do not leak store state across renders.
- Skill and sibling references: [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#zustand), [Security](../foundations/security.md), [Testing](../foundations/testing.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md), [Architecture](../foundations/architecture.md), [Routing & URL State](../foundations/routing-and-url-state.md), [TanStack Query](tanstack-query.md), [Redux Toolkit](redux-toolkit.md).
- Maintainer docs: [Zustand documentation](https://zustand.docs.pmnd.rs/), [Prevent rerenders with useShallow](https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow).
