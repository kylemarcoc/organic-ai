---
trigger: model_decision
description: "Redux Toolkit v2+ guardrails: makeStore factories, React-Redux typed hooks, createSlice, createSelector, createListenerMiddleware, and session resets."
---

# Redux Toolkit Guardrails

## Scope and ownership

Redux Toolkit (`@reduxjs/toolkit >= 2.0` with `react-redux`) is an **optional alternative to [Zustand](zustand.md)** for **shared client-only UI/session state, deterministic reducers, and `createListenerMiddleware` side effects**. Choose one client-state layer per app outside an explicit migration boundary, and never duplicate server caches, URL state, or form drafts ([State and data ownership](../../README.md#state-and-data-ownership)).

Adjacent: [RTK Query](rtk-query.md), [Zustand](zustand.md) (alternative), [Routing & URL State](../engineering/routing-and-url-state.md), [React Hook Form](react-hook-form.md), [Security](../engineering/security.md).

## Guardrails

### Do

- **Isolate stores with `makeStore()`:** wrap `configureStore` in a factory so SSR requests and tests never share module singletons.
- **Define typed hooks once via React-Redux v9.1+ `.withTypes<>()`:** export `useDispatch.withTypes<AppDispatch>()`, `useSelector.withTypes<RootState>()`, and `useStore.withTypes<AppStore>()` for feature imports.
- **Author slices with `createSlice` and builder `extraReducers`:** either mutate Immer `draft` in place or return a new object (never both); append custom middleware via `getDefaultMiddleware().concat(...)` so built-in checks stay active.
- **Keep state and actions strictly serializable:** store plain objects, arrays, primitives, and ISO strings only (never `Date`, `Map`, `Set`, functions, class instances, or Promises).
- **Memoize derived selectors and normalize collections:** wrap filtering, mapping, sorting, or object/array creation in `createSelector`; use `createEntityAdapter` for keyed entities and `combineSlices` for lazy route slice injection.
- **Use `createListenerMiddleware` for reactive cross-slice effects:** pair `listenerApi.cancelActiveListeners()` + `listenerApi.delay(...)` for debounced/latest-only flows; reserve `createAsyncThunk.withTypes<...>()` for imperative non-RTK-Query async work (forwarding `thunkAPI.signal` and normalizing errors with `rejectWithValue`).
- **Reset user/session slices on logout or account switch** via an explicit reset action or root-reducer reset ([Security](../engineering/security.md)).

### Don't

- **Never use deprecated or legacy pre-RTK / RTK v1 APIs:** avoid `@deprecated` `createStore` (`configureStore`), `@deprecated` `AnyAction` (`Action`/`UnknownAction`), and `@deprecated` `batch` (automatic since React 18)—enforced via `@typescript-eslint/no-deprecated` ([TypeScript](../../shared/typescript.md)); avoid legacy React-Redux `connect` HOC (use typed hooks), manual `switch` reducers, and removed RTK v1 object-notation `extraReducers: { ... }`.
- **Never select the entire root state** (`useAppSelector((state) => state)`).
- **Never disable `serializableCheck` or `immutableCheck` globally**—fix the non-serializable value or narrowly ignore specific action paths when persistence middleware requires it.

## Minimal patterns

### Store factory, `.withTypes<>()` hooks, resettable slice, and memoized selector

```ts
import { configureStore, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector, useStore } from 'react-redux';

export const workspaceUiSlice = createSlice({
  name: 'workspaceUi',
  initialState: { filter: '', pinnedIds: [] as string[] },
  reducers: {
    setFilter(state, action: PayloadAction<string>) {
      state.filter = action.payload;
    },
    resetWorkspaceUi: () => ({ filter: '', pinnedIds: [] }),
  },
});

export const { setFilter, resetWorkspaceUi } = workspaceUiSlice.actions;

export function makeStore() {
  return configureStore({ reducer: { workspaceUi: workspaceUiSlice.reducer } });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();

export const selectMatchingPinnedIds = createSelector(
  [(s: RootState) => s.workspaceUi.pinnedIds, (s: RootState) => s.workspaceUi.filter],
  (pinnedIds, filter) => {
    const q = filter.trim().toLowerCase();
    return q ? pinnedIds.filter((id) => id.toLowerCase().includes(q)) : pinnedIds;
  },
);
```

## Verification and references

- Unit test slice reducers, logout resets, selector reference stability (`select(state) === select(state)`), and SSR/concurrent store isolation; verify zero dev serializability or memoization warnings in Redux DevTools.
- Docs: [Redux Toolkit Documentation](https://redux-toolkit.js.org/), [Redux Style Guide](https://redux.js.org/style-guide/), [React-Redux TypeScript Hooks](https://react-redux.js.org/using-react-redux/usage-with-typescript).
