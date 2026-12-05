---
trigger: model_decision
description: "TanStack Table v8+ guardrails: stable columns/data, React Compiler 'use no memo', getRowId, manual* server state, URL sync, and accessible markup."
---

# TanStack Table Guardrails

## Scope and ownership

TanStack Table (`@tanstack/react-table` v8+, `>= 8.13.0` for `rowCount`) is an **optional** headless table guardrail for multi-column sorting, filtering, pagination, pinning, or row selection (use plain semantic `<table>` for small static tables). It owns `createColumnHelper`, referential stability, `'use no memo'`, `getRowId`, server `manual*` contracts, and `flexRender` markup.

Adjacent: [Routing & URL State](../engineering/routing-and-url-state.md), [TanStack Query](tanstack-query.md), [TanStack Virtual](tanstack-virtual.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md).

## Guardrails

### Do

- **Keep `columns` and `data` referentially stable:** hoist static `columns` to module scope (or `useMemo` when prop-dependent) and pass a module-level `EMPTY_ROWS` constant (`rows ?? EMPTY_ROWS`) instead of inline `[]` to prevent infinite re-render loops.
- **Preserve React Compiler compatibility:** add a narrowly scoped `'use no memo'` directive inside components calling `useReactTable()` when React Compiler is enabled because v8 returns mutable instances.
- **Provide a stable `getRowId`:** set `getRowId: (row) => row.id` whenever selection, expansion, or inline mutations exist.
- **Keep client vs. server table ownership mutually exclusive:** for server-driven tables, enable `manualPagination`, `manualSorting`, and `manualFiltering` with `rowCount` (`>= 8.13.0`) or `pageCount`, and omit client `getSortedRowModel` / `getFilteredRowModel` / `getPaginationRowModel`.
- **Derive shareable table state from the URL:** pass parsed URL search params into `state` and forward `onSortingChange`/`onPaginationChange` to router updates ([Routing & URL State](../engineering/routing-and-url-state.md#do)).
- **Render semantic accessible markup with `flexRender`:** use `<table>`, `<thead>`, `<th scope="col">`, `<tbody>`, `<td>`; set `aria-sort="ascending" | "descending" | "none"` on sortable `<th>` and trigger sorting via an inner `<button type="button">` ([Accessibility](../design/accessibility.md#do)).
- **Prefer server pagination before virtualizing:** layer [TanStack Virtual](tanstack-virtual.md) only when one scrollable pane must hold thousands of rows and profiling confirms a DOM bottleneck ([Performance](../engineering/performance.md#do)).

### Don't

- **Never attach `onClick` directly to `<th>` or `<tr>`** without an accessible control (`<button type="button">`, `<input type="checkbox">`, or `<a href>`).
- **Never sync table state back and forth with `useEffect`** when the URL or parent owns the state.
- **Never rely on array-index row IDs (`0`, `1`, `2`)** when rows sort, filter, paginate, or mutate.

## Minimal patterns

### Server-driven typed table with stable `columns`, `getRowId`, and `aria-sort`

```tsx
import {
  createColumnHelper, flexRender, getCoreRowModel, useReactTable, type SortingState,
} from '@tanstack/react-table';

export interface InvoiceRow { id: string; customer: string; totalFormatted: string }

const EMPTY_ROWS: InvoiceRow[] = [];
const columnHelper = createColumnHelper<InvoiceRow>();
const COLUMNS = [
  columnHelper.accessor('customer', { header: 'Customer', enableSorting: true }),
  columnHelper.accessor('totalFormatted', { header: 'Total', enableSorting: true }),
];

export function InvoiceTable({ rows, rowCount, sorting, onSortingChange }: {
  rows?: InvoiceRow[]; rowCount: number; sorting: SortingState; onSortingChange: (next: SortingState) => void;
}) {
  'use no memo';
  const table = useReactTable({
    data: rows ?? EMPTY_ROWS, columns: COLUMNS, getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(), manualSorting: true, manualPagination: true, rowCount,
    state: { sorting },
    onSortingChange: (up) => onSortingChange(typeof up === 'function' ? up(sorting) : up),
  });

  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const s = h.column.getIsSorted();
                const ariaSort = s === 'asc' ? 'ascending' : s === 'desc' ? 'descending' : 'none';
                return (
                  <th key={h.id} scope="col" aria-sort={h.column.getCanSort() ? ariaSort : undefined}>
                    {h.column.getCanSort() ? (
                      <button type="button" onClick={h.column.getToggleSortingHandler()}>
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </button>
                    ) : flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="tabular-nums">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

## Verification and references

- Verify sorting, pagination, and row selection survive refetches without stale IDs or extra renders; test keyboard sorting and `aria-sort` via `getByRole('columnheader')` / `getByRole('button')` ([Testing](../engineering/testing.md), [Accessibility](../design/accessibility.md)).
- Docs: [TanStack Table v8 Docs](https://tanstack.com/table/latest/docs/introduction), [Data & Referential Stability](https://tanstack.com/table/latest/docs/guide/data), [Pagination](https://tanstack.com/table/latest/docs/guide/pagination).
