---
trigger: model_decision
description: "TanStack Table guardrails: apply when planning, building, or updating @tanstack/react-table v8+ tables, column definitions, server-side pagination/sorting/filtering, row selection, React Compiler compatibility, or accessible table markup."
---

# TanStack Table Guardrails

## Scope and ownership

TanStack Table (`@tanstack/react-table` v8+) is an **optional** headless table guardrail—apply it when a screen needs structured multi-column sorting, filtering, pagination, column visibility/pinning, or row selection (use a plain semantic `<table>` for simple static or small tables). It owns typed `createColumnHelper` column definitions, referential stability for `columns`/`data`, React Compiler compatibility (`'use no memo'`), stable `getRowId`, explicit client vs. server (`manual*` + `rowCount`) state contracts, controlled table state wiring, `flexRender`, and accessible sortable table markup.

Non-overlapping rules live in sibling docs: [Routing & URL State](../engineering/routing-and-url-state.md) owns URL search-param parsing, canonical serialization, and `push`/`replace` history for shareable sort/filter/page state; [TanStack Query](tanstack-query.md) owns server fetches, query keys, and `placeholderData: keepPreviousData`; [TanStack Virtual](tanstack-virtual.md) owns row virtualization when profiling confirms a large-DOM bottleneck; [Accessibility](../design/accessibility.md) owns semantic `<table>` structure and keyboard/ARIA rules; [UI Craft](../design/ui-craft.md) owns numeric `tabular-nums` alignment and horizontal-scroll table containment; [Performance](../engineering/performance.md) owns profiling baselines; and [TypeScript](../../shared/typescript.md) owns strict typing.

## Guardrails

### Do

- **Keep `columns` and `data` referentially stable:** define static `columns` at module scope (or memoize with `useMemo` when callbacks/formatters depend on props) and pass a module-level `EMPTY_ROWS` constant (`data ?? EMPTY_ROWS`) rather than an inline `[]` literal, preventing infinite re-render loops in `useReactTable`.
- **Preserve React Compiler compatibility:** `@tanstack/react-table` v8 returns mutable table/row/cell instances; when React Compiler is enabled in the repository, add a narrowly scoped `'use no memo'` directive inside components that call `useReactTable()` so sorting, selection, and pagination updates never go stale.
- **Provide a stable `getRowId` for interactive tables:** set `getRowId: (row) => row.id` whenever row selection, expansion, or inline mutations exist so selected IDs stay accurate across sorts, refetches, and page changes.
- **Keep client-side vs. server-side table ownership mutually exclusive:** for server-driven tables, enable `manualPagination`, `manualSorting`, and `manualFiltering`, supply `rowCount` (or `pageCount`), and omit client-side `getSortedRowModel` / `getFilteredRowModel` / `getPaginationRowModel` so the client never double-filters or miscomputes page totals on a single server page.
- **Derive shareable table state from the URL instead of mirroring it:** pass parsed URL search params into `state: { sorting, pagination, columnFilters }` and translate `onSortingChange` / `onPaginationChange` into router updates ([Routing & URL State](../engineering/routing-and-url-state.md#do)) rather than syncing `useState` ↔ URL via `useEffect`.
- **Render semantic, accessible table markup with `flexRender`:** render column headers and cells via `flexRender(...)` inside semantic `<table>`, `<thead>`, `<th scope="col">`, `<tbody>`, and `<td>` elements; set `aria-sort="ascending" | "descending" | "none"` on sortable `<th>` elements and place a real `<button type="button">` inside the `<th>` to trigger sorting ([Accessibility](../design/accessibility.md#do)).
- **Virtualize rows only after profiling:** keep server-side pagination as the primary bound for large datasets, and layer [TanStack Virtual](tanstack-virtual.md) only when a screen must display thousands of rows in one scrollable pane and profiling confirms a DOM bottleneck ([Performance](../engineering/performance.md#do)).

### Don't

- **Never pass inline `columns={[...]}` or `data={query.data ?? []}` literals directly to `useReactTable`**, which recreates references every render and can trigger infinite loops.
- **Never mix server-side pagination/sorting with client-side `getSortedRowModel` or `getFilteredRowModel`** on partial server pages.
- **Never rely on array-index row IDs (`0`, `1`, `2`) for row selection or expansion** when rows can sort, filter, paginate, or mutate.
- **Never attach `onClick` directly to `<th>` or `<tr>` without an accessible interactive control** (use `<button type="button">` for sort headers and `<input type="checkbox">` / `<button>` / `<a href>` for row actions).
- **Never sync TanStack Table state back and forth with `useEffect`** when the URL or parent owns the state.

## Minimal patterns

### Server-driven typed table with stable `columns`, `getRowId`, and accessible `aria-sort`

```tsx
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';

export interface InvoiceRow {
  id: string;
  customer: string;
  totalFormatted: string;
}

const EMPTY_ROWS: readonly InvoiceRow[] = [];
const columnHelper = createColumnHelper<InvoiceRow>();

const INVOICE_COLUMNS = [
  columnHelper.accessor('customer', {
    header: 'Customer',
    enableSorting: true,
  }),
  columnHelper.accessor('totalFormatted', {
    header: 'Total',
    enableSorting: true,
  }),
];

interface InvoiceTableProps {
  rows: readonly InvoiceRow[] | undefined;
  rowCount: number;
  sorting: SortingState;
  onSortingChange: (next: SortingState) => void;
}

export function InvoiceTable({ rows, rowCount, sorting, onSortingChange }: InvoiceTableProps) {
  'use no memo';

  const table = useReactTable({
    data: (rows ?? EMPTY_ROWS) as InvoiceRow[],
    columns: INVOICE_COLUMNS,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    rowCount,
    state: { sorting },
    onSortingChange: (updater) => {
      onSortingChange(typeof updater === 'function' ? updater(sorting) : updater);
    },
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const ariaSort =
                  sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';

                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={header.column.getCanSort() ? ariaSort : undefined}
                    className="px-4 py-2.5 font-medium text-slate-700"
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-slate-100">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2.5 tabular-nums">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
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

- Verify sorting, pagination, and row selection survive data refetches without stale selection IDs or extra renders; verify keyboard navigation and `aria-sort` announcements in component tests using accessible `getByRole('columnheader')` / `getByRole('button')` locators ([Testing](../engineering/testing.md), [Accessibility](../design/accessibility.md)).
- Sibling references: [Routing & URL State](../engineering/routing-and-url-state.md), [TanStack Query](tanstack-query.md), [TanStack Virtual](tanstack-virtual.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Performance](../engineering/performance.md), [TypeScript](../../shared/typescript.md).
- Maintainer docs: [TanStack Table v8 Docs](https://tanstack.com/table/latest/docs/introduction), [Data & Referential Stability](https://tanstack.com/table/latest/docs/guide/data), [Pagination & Server-Side State](https://tanstack.com/table/latest/docs/guide/pagination).
