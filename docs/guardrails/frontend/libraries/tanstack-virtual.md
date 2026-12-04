---
trigger: model_decision
description: "TanStack Virtual guardrails: apply when planning or virtualizing large lists, tables, or grids with @tanstack/react-virtual, handling dynamic row measurement, scroll-container layout, infinite-scroll integration, or virtualized list accessibility and testing."
---

# TanStack Virtual Guardrails

## Scope and ownership

TanStack Virtual (`@tanstack/react-virtual` v3+) is an **optional** virtualization guardrail—apply it **only** after profiling confirms a production DOM or render bottleneck ([Performance](../engineering/performance.md#do)) and simpler bounds (server-side pagination, filtering, or CSS `content-visibility: auto`) are insufficient. It owns headless `useVirtualizer` / `useWindowVirtualizer` setup, bounded scroll-container layout, compositor-safe item positioning, stable `getItemKey` and externalized row state, dynamic `measureElement` sizing, React 19 (`useFlushSync`) and React Compiler compatibility, infinite-scroll handoff, virtualized ARIA semantics and focus coordination, and JSDOM/browser test sizing. When extending a repository that already uses `react-window` v2+, follow its established library rather than adding a second virtualizer.

Non-overlapping rules live in sibling docs: [Performance](../engineering/performance.md) owns profiling baselines, anti-premature-optimization discipline, and compositor animation defaults; [Accessibility](../design/accessibility.md) owns WCAG 2.2 AA rules, semantic HTML, and focus lifecycles; [Testing](../engineering/testing.md) owns test layer selection, accessible locators, and `userEvent`; [TanStack Query](tanstack-query.md) owns `useInfiniteQuery`, caching, and cancellation; optional [TanStack Table](tanstack-table.md) owns table column/sort/pagination state; [React](react.md) owns component/hook purity and key stability; [Tailwind CSS](tailwind-css.md) owns utility layout and spacing; and [TypeScript](../../shared/typescript.md) owns strict typing.

## Guardrails

### Do

- **Confirm the bottleneck and rule out simpler bounds first:** profile in a production build per [Performance](../engineering/performance.md#do); prefer server-side pagination/filtering or CSS `content-visibility: auto` (paired with `contain-intrinsic-size`) for moderate static lists before introducing JavaScript virtualization.
- **Give the scroll container explicit bounded dimensions and position items with `transform`:** attach `getScrollElement` to a container with constrained height/width and `overflow-auto` (or use `useWindowVirtualizer` for document scrolling), render a `position: relative` inner spacer sized to `virtualizer.getTotalSize()`, and position virtual rows via `transform: translateY(${virtualItem.start}px)` (compositor-only) rather than `top`/`left`.
- **Provide stable item keys (`getItemKey`) and keep durable row state outside recycled rows:** pass `getItemKey: (index) => items[index].id` whenever items can be inserted, removed, reordered, or filtered, and store selection, expansion, or editable draft state in a parent component or store—virtualized rows unmount when scrolled out of view and lose local `useState`.
- **Measure variable-height rows cleanly with `measureElement`:** supply a realistic `estimateSize` fallback, set `data-index={virtualItem.index}` and `ref={virtualizer.measureElement}` on each dynamic row, and give media inside rows explicit dimensions to prevent scroll jumping ([Performance](../engineering/performance.md#do)).
- **Keep React 19 and React Compiler compatibility intact:** set `useFlushSync: false` on `useVirtualizer` when React 19 emits `flushSync` lifecycle warnings during scroll, and add a narrowly scoped `'use no memo'` directive only if React Compiler over-memoizes `getVirtualItems()` into stale output.
- **Coordinate infinite loading outside render:** when pairing with [TanStack Query](tanstack-query.md) (`useInfiniteQuery`), trigger `fetchNextPage()` inside an effect or scroll callback when the last virtual item approaches `items.length`, guarded by `hasNextPage && !isFetchingNextPage`.
- **Preserve virtualized list/grid accessibility and keyboard focus:** expose logical collection size and position (`role="list"` / `role="listitem"` with `aria-setsize` / `aria-posinset`, or `role="grid"` with `aria-rowcount` / `aria-rowindex`, plus an accessible label), provide in-app search/filter when users must locate off-screen items (browser `Ctrl+F` cannot search unmounted DOM nodes), and coordinate programmatic navigation with `virtualizer.scrollToIndex(...)` so focused rows do not silently drop focus on unmount ([Accessibility](../design/accessibility.md#do)).
- **Supply deterministic viewport dimensions in tests:** pass `initialRect` (or run tests in Vitest Browser Mode / Playwright) when testing virtualized views, because JSDOM reports `0px` container dimensions and renders zero virtual rows by default ([Testing](../engineering/testing.md#do)).

### Don't

- **Never install or recommend legacy `react-virtualized`** (or `react-window` v1 + `react-virtualized-auto-sizer`) in new React 19 apps, and never virtualize short lists without a measured production bottleneck ([Performance](../engineering/performance.md#dont)).
- **Never omit bounded dimensions on the scroll container** (which collapses the list or disables windowing) or position virtual rows with layout-triggering `top`, `left`, or `margin` styles.
- **Never store durable UI state (selections, expanded toggles, unsaved inputs) in local `useState` inside recycled virtual rows**, or rely on array-index keys for mutable/filterable datasets.
- **Never call `fetchNextPage()` during render** or omit `hasNextPage && !isFetchingNextPage` guards when wiring infinite scroll.
- **Never strip collection/table ARIA semantics** or weaken/skip tests when virtual rows fail to render in JSDOM.

## Minimal patterns

### Accessible dynamic-height vertical list (`@tanstack/react-virtual` + React 19)

```tsx
import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

export interface ActivityItem {
  id: string;
  summary: string;
  timestamp: string;
}

interface ActivityFeedProps {
  items: readonly ActivityItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function ActivityFeed({ items, selectedId, onSelect }: ActivityFeedProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollContainerRef.current,
    getItemKey: (index) => items[index]?.id ?? index,
    estimateSize: () => 56,
    overscan: 5,
    useFlushSync: false,
  });

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div
      ref={scrollContainerRef}
      className="h-[480px] overflow-auto rounded-lg border border-slate-200"
    >
      <div
        role="list"
        aria-label="Activity feed"
        className="relative w-full"
        style={{ height: `${virtualizer.getTotalSize()}px` }}
      >
        {virtualItems.map((virtualItem) => {
          const item = items[virtualItem.index];
          if (!item) return null;
          const isSelected = item.id === selectedId;

          return (
            <div
              key={virtualItem.key}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={virtualItem.index + 1}
              data-index={virtualItem.index}
              ref={virtualizer.measureElement}
              style={{ transform: `translateY(${virtualItem.start}px)` }}
              className="absolute top-0 left-0 w-full border-b border-slate-100"
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(item.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm"
              >
                <span className="truncate font-medium">{item.summary}</span>
                <span className="shrink-0 text-slate-500">{item.timestamp}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

## Verification and references

- Profile scrolling in a production build with Chrome DevTools Performance (`INP <= 200 ms`, no forced layout thrashing), verify durable row state survives scrolling away and back, verify screen-reader item counts and keyboard focus behavior, and verify component tests render rows via `initialRect` or Vitest Browser Mode / Playwright.
- Sibling references: [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [Testing](../engineering/testing.md), [TanStack Query](tanstack-query.md), [TanStack Table](tanstack-table.md), [React](react.md), [Tailwind CSS](tailwind-css.md), [TypeScript](../../shared/typescript.md).
- Maintainer docs: [TanStack Virtual Overview](https://tanstack.com/virtual/latest/docs/introduction), [TanStack Virtual API (`useVirtualizer`)](https://tanstack.com/virtual/latest/docs/api/virtualizer), [Dynamic Sizing](https://tanstack.com/virtual/latest/docs/framework/react/examples/dynamic), [Infinite Scroll with TanStack Query](https://tanstack.com/virtual/latest/docs/framework/react/examples/infinite-scroll).
