# Redux Toolkit Guardrails

## Scope and ownership

Redux Toolkit (`@reduxjs/toolkit` with `react-redux`) is an **optional alternative to [Zustand](zustand.md)** when a project chooses or already uses Redux for **shared client-only UI/session state, deterministic reducer workflows, and reactive side-effect middleware (`createListenerMiddleware`)**. It must **not** duplicate remote server caches owned by [RTK Query](rtk-query.md) (or optional [TanStack Query](tanstack-query.md)), shareable URL state ([Routing & URL State](../foundations/routing-and-url-state.md)), or active form drafts ([React Hook Form](react-hook-form.md)). Choose one client-state layer per application rather than running overlapping Zustand and Redux stores outside an explicit migration boundary.

## Guardrails

### Do

- **Build stores with `configureStore` and a `makeStore()` factory** (especially in tests and SSR apps so each request/test gets an isolated store instead of sharing a module-level singleton).
- **Define typed hooks once using React-Redux v9.1+ `.withTypes<>()`** (`useDispatch.withTypes<AppDispatch>()`, `useSelector.withTypes<RootState>()`, `useStore.withTypes<AppStore>()`) and import those hooks across features instead of untyped `useDispatch`/`useSelector`.
- **Author slices with `createSlice` and builder-callback `extraReducers: (builder) => { ... }`.** Keep Immer updates idiomatic (either mutate the `draft` in place or return a new state object—never both), and append custom middleware via `getDefaultMiddleware().concat(...)` so built-in serializability and immutability checks remain active.
- **Keep Redux state and actions strictly serializable** (plain objects, arrays, primitives, ISO date strings—never `Date`, `Map`, `Set`, functions, class instances, or Promises).
- **Memoize derived or non-primitive selectors with `createSelector`** whenever a selector filters, maps, sorts, or constructs a new object/array so unrelated dispatches do not trigger redundant re-renders; use `createEntityAdapter` for normalized collections of keyed entities and `combineSlices` for lazy slice injection on code-split routes.
- **Use `createListenerMiddleware` for reactive cross-slice side effects** (using `listenerApi.cancelActiveListeners()` + `listenerApi.delay(...)` for debounced or latest-only flows) instead of chaining `useEffect` dispatches; reserve `createAsyncThunk.withTypes<...>()` for imperative non-RTK-Query async flows (forwarding `thunkAPI.signal` and normalizing errors via `rejectWithValue`).
- **Reset user- and session-scoped slices on logout or account switch** via an explicit reset action or root-reducer reset so private client state never leaks across sessions ([React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).

### Don't

- **Never use deprecated or legacy pre-RTK / RTK v1 APIs:** avoid `@deprecated` `createStore` (use `configureStore`), `@deprecated` `AnyAction` (use `Action` or `UnknownAction`), `@deprecated` React-Redux `connect` (use typed hooks), `@deprecated` `batch` (automatic since React 18), manual `switch` reducers, or removed RTK v1 object-notation `extraReducers: { ... }`—enforce via `@typescript-eslint/no-deprecated` ([TypeScript](../framework-agnostic/typescript.md)).
- **Never select the entire root state** (`useAppSelector((state) => state)`) or return freshly allocated objects/arrays from an unmemoized selector.
- **Never mirror remote query responses into a manual slice via `useEffect`**—let [RTK Query](rtk-query.md) (or optional [TanStack Query](tanstack-query.md)) own server state.
- **Never disable `serializableCheck` or `immutableCheck` globally** to silence warnings; fix the non-serializable value or narrowly scope ignored action paths when persistence middleware requires it.

## Minimal patterns

### Store factory, `.withTypes<>()` hooks, resettable slice, and memoized selector

```ts
import {
  configureStore,
  createSelector,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { useDispatch, useSelector, useStore } from 'react-redux';

export interface WorkspaceUiState {
  sidebarOpen: boolean;
  filter: string;
  pinnedIds: string[];
}

const initialState: WorkspaceUiState = {
  sidebarOpen: true,
  filter: '',
  pinnedIds: [],
};

export const workspaceUiSlice = createSlice({
  name: 'workspaceUi',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setFilter(state, action: PayloadAction<string>) {
      state.filter = action.payload;
    },
    togglePin(state, action: PayloadAction<string>) {
      const id = action.payload;
      const idx = state.pinnedIds.indexOf(id);
      if (idx >= 0) {
        state.pinnedIds.splice(idx, 1);
      } else {
        state.pinnedIds.push(id);
      }
    },
    resetWorkspaceUi: () => initialState,
  },
});

export const { toggleSidebar, setFilter, togglePin, resetWorkspaceUi } =
  workspaceUiSlice.actions;

export function makeStore() {
  return configureStore({
    reducer: {
      workspaceUi: workspaceUiSlice.reducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();

const selectPinnedIds = (state: RootState) => state.workspaceUi.pinnedIds;
const selectFilter = (state: RootState) => state.workspaceUi.filter;

export const selectMatchingPinnedIds = createSelector(
  [selectPinnedIds, selectFilter],
  (pinnedIds, filter) => {
    const normalized = filter.trim().toLowerCase();
    return normalized
      ? pinnedIds.filter((id) => id.toLowerCase().includes(normalized))
      : pinnedIds;
  },
);
```

## Verification and references

- Unit test slice reducers, logout reset behavior, memoized selector reference stability (`selectMatchingPinnedIds(state) === selectMatchingPinnedIds(state)`), and per-request store isolation in SSR or concurrent tests.
- Check Redux DevTools action traces and verify zero serializability or selector-memoization warnings in development.
- Skill and sibling references: [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md), [Security](../foundations/security.md), [Testing](../foundations/testing.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md), [Architecture](../foundations/architecture.md), [Routing & URL State](../foundations/routing-and-url-state.md), [RTK Query](rtk-query.md).
- Maintainer docs: [Redux Toolkit documentation](https://redux-toolkit.js.org/), [Redux Style Guide](https://redux.js.org/style-guide/), [Usage with TypeScript](https://redux-toolkit.js.org/usage/usage-with-typescript), [React-Redux TypeScript hooks](https://react-redux.js.org/using-react-redux/usage-with-typescript).
