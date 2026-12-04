---
trigger: model_decision
description: "UI craft guardrails: apply when planning, designing, or styling UI consistency, visual hierarchy, typography, padding/gap/margin spacing rhythm, mobile-first responsive layouts, loading/empty/error UI states, or product copy."
---

# UI Craft Guardrails

## Scope and ownership

UI Craft owns styling-agnostic visual hierarchy, cross-screen UI consistency (shared component/size/radius/surface scales), typography and spacing role rhythm (padding vs. gap vs. margin), surface restraint, mobile-first and intrinsic responsive layout resilience, complete interactive and async UI state anatomy, action hierarchy, honest domain copy, and anti-AI-slop defaults.

Sibling guardrails own adjacent domains: [Accessibility](accessibility.md) owns WCAG 2.2 AA contrast and target-size ratios, semantic HTML, keyboard/focus lifecycles, ARIA, and live regions; [Performance](../engineering/performance.md) owns `CLS <= 0.1`, compositor-only motion, and media/font loading; [Error Handling](../engineering/error-handling.md) owns Error Boundaries, failure propagation, retry/recovery semantics, and sanitized error messages; [Tailwind CSS](../libraries/tailwind-css.md) owns utility syntax, `@theme` tokens, spacing/container-query/cascade utilities, and static class detection; [Lucide React](../libraries/lucide-react.md) owns icon sizing and stroke consistency; [Internationalization (i18n)](i18n.md) owns localized copy, text-expansion headroom, and RTL/bidi layout; and [React](../libraries/react.md) owns pure rendering and state ownership.

## Guardrails

### Do

- **Match existing systems first and enforce cross-screen UI consistency:** reuse existing design tokens, typography, and shared component primitives with a small, consistent scale for control sizes/heights, internal paddings, border radii (outer container radius `>=` inner control radius), borders, and surface elevation tiers; keep sibling controls in the same toolbar or form row height-matched and optically aligned, and maintain consistent page-shell max-widths and horizontal gutters across routes. On new or brand screens, establish a deliberate palette, typographic scale, clear focal point, and purposeful motion (`prefers-reduced-motion`).
- **Establish clear visual hierarchy and readable typography:** use a restrained scale with clear primary/secondary/muted contrast, constrain long-form prose to a comfortable reading measure (`~45–75ch`), align labels and values consistently (start-aligned text, end-aligned numeric columns), and apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to dynamic counters, prices, and numeric table columns.
- **Separate padding, gap, and margin responsibilities with flat surface layering:**
  - **Padding** belongs to the container or surface itself for internal breathing room (page gutters, section/card insets, control padding)—avoid double-padding nested wrappers.
  - **Gap** belongs to parent layout containers (`flex`/`grid` `gap`) for sibling spacing on a consistent proximity scale (tighter within related groups, wider between distinct sections).
  - **Margin** is reserved for deliberate layout exceptions (centering a page shell, pushing a trailing flex action, sticky scroll offsets, or typographic prose flow)—never baked onto reusable component roots or used to fake container padding.
  - Prefer whitespace, subtle borders, or dividers over nested card-in-card wrappers.
- **Build mobile-first, intrinsically responsive layouts that survive zoom and real content:** author narrow/mobile layouts first and layer wider breakpoints only where content needs room; prefer intrinsic/fluid sizing and container queries for reusable components placed in varying slots; scale page and section gutters down on small viewports; use `min-height` over fixed `height` on text-bearing controls and cards so wrapped or 200%–400% zoomed text never clips; handle long names, emails, and IDs cleanly (wrapping, intentional truncation, and flex/grid shrink bounds); wrap toolbars cleanly across narrow widths (`~390px`); contain wide tables and scrollable panes cleanly without shrinking fixed-size controls; and keep sticky bars compact and safe-area-aware on mobile.
- **Complete the full UI state anatomy:** cover default, hover/active/focus, disabled, loading (dimension-matched skeletons/pending cues), empty (clear message + next action), and error (recoverable retry/guidance) states so interfaces stay coherent beyond the happy path.
- **Maintain clear action hierarchy and theme coherence:** keep at most one primary CTA emphasis per section or form, visually distinguish destructive actions from primary actions, wire every rendered control to real behavior, and declare one consistent light/dark theme strategy with cohesive surface/border/text pairings.
- **Write concise, realistic domain copy:** use domain-grounded labels, helper text, and sample data that clarify what the user can do next.

### Don't

- **Never ship structural or decorative AI-slop:** omit unrequested KPI summary strips, fake sparklines/charts, redundant metric cards, card-in-card nesting clutter, unrequested decorative motion, or decorative placeholder widgets on functional screens.
- **Never let equivalent controls or surfaces drift across screens** with ad-hoc per-view paddings, mismatched row heights, inconsistent radii/borders, or double-padded nested wrappers.
- **Never ship dead or deceptive controls:** forbid no-op buttons (`onClick={() => {}}`), dead links (`href="#"`), non-working filter/search inputs, or fake status badges detached from real state.
- **Never ship placeholder copy or marketing hype:** forbid `Lorem ipsum`, `John Doe`, `Acme Corp`, generic hype (`"Supercharge your workflow"`, `"Seamless"`, `"Unlock the power of"`), or gratuitous UI emojis unless domain-requested.
- **Never compete with multiple primary CTAs in the same section or form** or style destructive actions identically to safe primary actions.
- **Never rely on fixed widths, fixed heights on text-bearing controls/cards, desktop-first overrides, bloated sticky chrome, or unbreakable strings** that trigger unintended horizontal overflow or clip wrapped/zoomed text on narrow viewports.
- **Never impose blanket aesthetic bans** on gradients, subtle blur, shadows, or brand color when they reinforce hierarchy, legibility, contrast, or intentional focal polish.

## Minimal patterns

### Responsive toolbar and horizontal-scroll table containment

```tsx
type LedgerRow = {
  id: string;
  account: string;
  reference: string;
  amountFormatted: string;
};

export function LedgerTableSection({
  totalCount,
  query,
  onQueryChange,
  onCreateEntry,
  rows,
}: {
  totalCount: number;
  query: string;
  onQueryChange: (nextQuery: string) => void;
  onCreateEntry: () => void;
  rows: readonly LedgerRow[];
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">Recent entries</h2>
          <p className="text-sm text-slate-600 tabular-nums">{totalCount} posted items</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="Filter entries"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Filter account or reference"
            className="min-w-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
          <button
            type="button"
            onClick={onCreateEntry}
            className="shrink-0 rounded-md bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            New entry
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full divide-y divide-slate-200 text-start text-sm">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">Account</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Reference</th>
              <th scope="col" className="px-4 py-2.5 text-end font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-900">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="max-w-xs truncate px-4 py-2.5 font-medium">{row.account}</td>
                <td className="px-4 py-2.5 text-slate-600 break-all">{row.reference}</td>
                <td className="px-4 py-2.5 text-end whitespace-nowrap tabular-nums">{row.amountFormatted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
```

### Honest collection states without card-in-card nesting

```tsx
type InvoiceItem = { id: string; customer: string; totalFormatted: string };

export function InvoiceListSection({
  status,
  items,
  hasActiveFilters = false,
  onRetry,
  onCreate,
  onClearFilters,
}: {
  status: 'loading' | 'error' | 'ready';
  items: readonly InvoiceItem[];
  hasActiveFilters?: boolean;
  onRetry: () => void;
  onCreate: () => void;
  onClearFilters?: () => void;
}) {
  if (status === 'loading') {
    return (
      <div aria-busy="true" className="flex flex-col gap-2">
        <div className="h-12 rounded-md bg-slate-100" />
        <div className="h-12 rounded-md bg-slate-100" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-4">
        <p className="text-sm text-red-900">Unable to load open invoices.</p>
        <button type="button" onClick={onRetry} className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-900">
          Retry
        </button>
      </div>
    );
  }

  if (items.length === 0 && hasActiveFilters) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-slate-300 p-6 text-center">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-slate-900">No matching invoices</p>
          <p className="text-sm text-slate-600">Try adjusting or clearing your active filters.</p>
        </div>
        {onClearFilters && (
          <button type="button" onClick={onClearFilters} className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-900">
            Clear filters
          </button>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-md border border-dashed border-slate-300 p-6 text-center">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-slate-900">No open invoices yet</p>
          <p className="text-sm text-slate-600">Create an invoice to track customer billing.</p>
        </div>
        <button type="button" onClick={onCreate} className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white">
          New invoice
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
          <span className="min-w-0 truncate text-sm font-medium text-slate-900">{item.customer}</span>
          <span className="shrink-0 text-sm text-slate-700 tabular-nums">{item.totalFormatted}</span>
        </li>
      ))}
    </ul>
  );
}
```

## Verification and references

- Inspect rendered routes across narrow mobile (`~390px`), intermediate tablet (`~768px`), and wide desktop viewports with long realistic content, 200% zoom, and across loading, empty, and error states.
- Verify consistent sibling control heights/paddings/radii, zero dead controls, at most one primary CTA emphasis per section or form, `tabular-nums` alignment, and no clipped text or unintended horizontal page overflow.
- Sibling references: [Accessibility](accessibility.md), [Routing & URL State](../engineering/routing-and-url-state.md), [Performance](../engineering/performance.md), [Error Handling](../engineering/error-handling.md), [Testing](../engineering/testing.md), [Internationalization (i18n)](i18n.md), [Tailwind CSS](../libraries/tailwind-css.md), [Lucide React](../libraries/lucide-react.md), [React](../libraries/react.md), [Storybook](../libraries/storybook.md).
- Maintainer and standards docs: [WAI-ARIA Tables Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/), [MDN `font-variant-numeric`](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), [Tailwind Responsive Design](https://tailwindcss.com/docs/responsive-design).
