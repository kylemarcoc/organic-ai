---
trigger: model_decision
description: "TanStack Virtual v3+ guardrails: profiled virtualization, measureElement, transform positioning, React 19 useFlushSync, ARIA semantics, and JSDOM test sizing."
---

# TanStack Virtual Guardrails

## Scope and ownership

TanStack Virtual (`@tanstack/react-virtual` v3+, `>= 3.13.0` for `useFlushSync`) is an **optional** virtualizer—apply **only** after production profiling ([Performance](../engineering/performance.md#do)) confirms pagination or CSS `content-visibility: auto` is insufficient. Honor existing `react-window` v2+ when extending repositories that already use it.

Adjacent: [Performance](../engineering/performance.md), [Accessibility](../design/accessibility.md), [Testing](../engineering/testing.md), [TanStack Query](tanstack-query.md), [TanStack Table](tanstack-table.md).

## Guardrails

### Do

- **Rule out simpler bounds first:** profile in a production build ([Performance](../engineering/performance.md#do)); prefer server-side pagination/filtering or CSS `content-visibility: auto` + `contain-intrinsic-size` for moderate static lists.
- **Bound the scroll container and position with `transform`:** constrain height/width with `overflow-auto` (or use `useWindowVirtualizer`), size a `relative` inner spacer to `virtualizer.getTotalSize()`, and position rows via `transform: translateY(${virtualItem.start}px)`.
- **Use stable `getItemKey` and lift durable row state:** set `getItemKey: (i) => items[i].id` for mutable/filterable lists, and store selection, expansion, or input drafts outside rows (off-screen rows unmount and lose `useState`).
- **Measure dynamic rows cleanly:** pass a realistic `estimateSize`, attach `data-index={virtualItem.index}` and `ref={virtualizer.measureElement}`, and give row media explicit dimensions to prevent scroll jump.
- **Keep React 19 and Compiler compatibility:** set `useFlushSync: false` (`>= 3.13.0`) if React 19 warns on `flushSync` during scroll, and add `'use no memo'` only if React Compiler caches stale `getVirtualItems()`.
- **Trigger infinite scroll outside render:** call `fetchNextPage()` in an effect or scroll callback guarded by `hasNextPage && !isFetchingNextPage` ([TanStack Query](tanstack-query.md)).
- **Preserve ARIA semantics and keyboard focus:** expose `role="list"`/`role="listitem"` (`aria-setsize`/`aria-posinset`) or `role="grid"` (`aria-rowcount`/`aria-rowindex`) with an accessible label, provide in-app search/filter (`Ctrl+F` skips unmounted nodes), and pair navigation with `virtualizer.scrollToIndex(...)` ([Accessibility](../design/accessibility.md#do)).
- **Supply viewport dimensions in tests:** pass `initialRect` in JSDOM (which reports `0px` and renders zero rows) or run in Vitest Browser Mode / Playwright ([Testing](../engineering/testing.md#do)).

### Don't

- **Never install legacy `react-virtualized` or `react-window` v1 + `react-virtualized-auto-sizer`** in new React 19 apps.
- **Never position virtual rows with layout-triggering `top`, `left`, or `margin` styles.**

## Minimal patterns

### Accessible dynamic-height vertical list (`@tanstack/react-virtual` + React 19)

```tsx
import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

export interface ActivityItem { id: string; summary: string; timestamp: string }

export function ActivityFeed({ items, selectedId, onSelect }: {
  items: readonly ActivityItem[]; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    getItemKey: (i) => items[i]?.id ?? i,
    estimateSize: () => 56,
    overscan: 5,
    useFlushSync: false,
  });

  return (
    <div ref={scrollRef} className="h-[480px] overflow-auto">
      <div role="list" aria-label="Activity feed" className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
        {virtualizer.getVirtualItems().map((vi) => {
          const item = items[vi.index];
          if (!item) return null;
          return (
            <div
              key={vi.key} role="listitem" aria-setsize={items.length} aria-posinset={vi.index + 1}
              data-index={vi.index} ref={virtualizer.measureElement}
              style={{ transform: `translateY(${vi.start}px)` }} className="absolute top-0 left-0 w-full"
            >
              <button type="button" aria-pressed={item.id === selectedId} onClick={() => onSelect(item.id)}>
                <span>{item.summary}</span> <span>{item.timestamp}</span>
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

- Profile scrolling in production Chrome DevTools (`INP <= 200 ms`, no forced layout), verify state survives off-screen scroll, verify screen-reader counts and focus, and test rendering with `initialRect` or Vitest Browser Mode / Playwright.
- Docs: [TanStack Virtual Overview](https://tanstack.com/virtual/latest/docs/introduction), [`useVirtualizer` API](https://tanstack.com/virtual/latest/docs/api/virtualizer), [Dynamic Sizing](https://tanstack.com/virtual/latest/docs/framework/react/examples/dynamic).
