---
trigger: model_decision
description: "UI craft guardrails: visual hierarchy, cross-screen consistency, typography, padding/gap/margin roles, mobile-first responsive fit, complete UI states, and anti-AI-slop copy."
---

# UI Craft Guardrails

## Scope and ownership

Owns styling-agnostic visual hierarchy, cross-screen consistency (size/radius/surface scales), typography, padding/gap/margin roles, surface restraint, mobile-first responsive layout, complete UI state anatomy, action hierarchy, honest domain copy, and anti-AI-slop defaults.

Adjacent: [Accessibility](accessibility.md), [Performance](../engineering/performance.md), [Error Handling](../engineering/error-handling.md), [Tailwind CSS](../libraries/tailwind-css.md), [Lucide React](../libraries/lucide-react.md), [i18n](i18n.md).

## Guardrails

### Do

- **Match existing systems and keep scales consistent across screens:** reuse existing design tokens, typography, and shared primitives with a small consistent scale for control heights, paddings, radii (`outer >= inner`), borders, and elevations; height-match and optically align sibling controls in toolbars/form rows, and keep page-shell max-widths and horizontal gutters uniform across routes. On new screens, establish a deliberate palette, typographic scale, clear focal point, and purposeful motion (`prefers-reduced-motion`).
- **Maintain clear hierarchy and readable typography:** clear primary/secondary/muted contrast, `~45–75ch` reading measure on long prose, start-aligned text, end-aligned numeric columns, and `tabular-nums` (`font-variant-numeric: tabular-nums`) on dynamic counters, prices, and numeric columns.
- **Separate padding, gap, and margin with flat surface layering:**
  - **Padding:** container/surface internal breathing room—avoid double-padding nested wrappers.
  - **Gap:** parent `flex`/`grid` sibling spacing on a proximity scale (tighter inside groups, wider between sections).
  - **Margin:** layout exceptions only (centering shells, pushing trailing flex actions, sticky offsets, prose flow)—never baked onto reusable component roots.
  - Prefer whitespace, subtle borders, or dividers over nested card-in-card wrappers.
- **Build mobile-first, intrinsically responsive layouts resilient to 200%–400% zoom:** layer wider breakpoints only where content needs room; prefer intrinsic sizing and container queries for reusable slot components; scale gutters down on mobile; use `min-height` over fixed `height` on text-bearing controls/cards so wrapped/zoomed text never clips; handle long strings cleanly (wrap, intentional truncation, `min-w-0` flex/grid shrink bounds); wrap toolbars cleanly at `~390px`; contain wide tables/panes in horizontal scroll wrappers without shrinking fixed controls; keep mobile sticky bars compact and safe-area-aware.
- **Cover full UI state anatomy:** default, hover/active/focus, disabled, loading (dimension-matched skeleton/pending cue), empty (message + primary next action), filtered-empty (clear-filters action), and recoverable error (retry/guidance).
- **Enforce action hierarchy and theme coherence:** at most one primary CTA emphasis per section/form, visually distinct destructive actions, every control wired to real behavior, and one coherent light/dark token strategy.
- **Write concise, domain-grounded copy** and realistic sample data clarifying the next user action.

### Don't

- **Never ship structural or decorative AI-slop:** omit unrequested KPI summary strips, fake sparklines/charts, redundant metric cards, card-in-card clutter, unrequested decorative motion, or decorative placeholder widgets.
- **Never ship dead or deceptive controls:** no-op buttons (`onClick={() => {}}`), dead `href="#"` links, non-working search/filters, or fake status badges detached from state.
- **Never ship placeholder copy or marketing hype:** forbid `Lorem ipsum`, `John Doe`, `Acme Corp`, hype (`"Supercharge"`, `"Seamless"`, `"Unlock the power of"`), or gratuitous UI emojis unless domain-requested.
- **Never impose blanket aesthetic bans** on gradients, subtle blur, shadows, or brand color when they reinforce hierarchy, legibility, contrast, or intentional polish.

## Minimal patterns

### Responsive toolbar, horizontal-scroll `tabular-nums` table, and state anatomy

```tsx
// Layout anatomy: parent gap (no child mt-*), min-w-0 shrink bounds, shrink-0 CTA, overflow-x-auto table, tabular-nums
<section className="flex flex-col gap-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0">
      <h2 className="text-lg font-semibold">Recent entries</h2>
      <p className="text-sm tabular-nums">{totalCount} posted items</p>
    </div>
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <input type="search" aria-label="Filter entries" value={query} onChange={(e) => onQueryChange(e.target.value)} className="min-w-0 px-3 py-1.5" />
      <button type="button" onClick={onCreate} className="shrink-0 px-3.5 py-1.5">New entry</button>
    </div>
  </div>
  <div className="overflow-x-auto rounded-md border">
    <table className="min-w-full text-start text-sm">
      <thead><tr><th scope="col">Account</th><th scope="col" className="text-end">Amount</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id}><td className="max-w-xs truncate">{r.account}</td><td className="text-end whitespace-nowrap tabular-nums">{r.amountFormatted}</td></tr>)}</tbody>
    </table>
  </div>
</section>
```

```tsx
// Complete collection state branching: loading -> error -> filtered-empty -> empty -> ready
if (status === 'loading') return <div aria-busy="true" className="flex flex-col gap-2"><div className="h-12 rounded-md bg-slate-100" /></div>;
if (status === 'error') return <div role="alert"><p>Unable to load invoices.</p><button type="button" onClick={onRetry}>Retry</button></div>;
if (items.length === 0 && hasActiveFilters) return <div><p>No matching invoices</p><button type="button" onClick={onClearFilters}>Clear filters</button></div>;
if (items.length === 0) return <div><p>No open invoices yet</p><button type="button" onClick={onCreate}>New invoice</button></div>;
```

## Verification and references

- Inspect rendered routes at `~390px`, `~768px`, and desktop with long realistic content, 200% zoom, and loading/empty/filtered-empty/error states—confirming consistent sibling heights/paddings/radii, zero dead controls, `<= 1` primary CTA per section, `tabular-nums`, and zero clipping or unintended horizontal overflow.
- Docs: [WAI-ARIA Tables Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/), [MDN `font-variant-numeric`](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric).
