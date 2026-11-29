# UI Craft Guardrails

## Scope and ownership

UI Craft owns styling-agnostic visual hierarchy, typography and spacing rhythm, surface restraint, responsive layout resilience, complete interactive and async UI state anatomy, action hierarchy, honest domain copy, and anti-AI-slop defaults.

Sibling guardrails own adjacent domains: [Accessibility](accessibility.md) owns WCAG 2.2 AA contrast and target-size ratios, semantic HTML, keyboard/focus lifecycles, ARIA, and live regions; [Performance](performance.md) owns `CLS <= 0.1`, compositor-only motion, and media/font loading; [Error Handling](error-handling.md) owns Error Boundaries, failure propagation, and sanitized error messages; [Tailwind CSS](../framework-agnostic/tailwind-css.md) owns utility syntax, `@theme` tokens, and static class detection; [Lucide React](../react-libraries/lucide-react.md) owns icon sizing and stroke consistency; and [React](../react-libraries/react.md) owns pure rendering and state ownership. For rendered visual QA across viewports, follow [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md); for reference-driven component creation, follow [React UI from Image](../../../.agents/skills/react-web-ui-from-image/SKILL.md).

## Guardrails

### Do

- **Match existing systems first; welcome intentional craft on greenfield screens:** reuse existing design tokens, typography, and component primitives when extending an app; on greenfield or brand screens, establish a deliberate palette, typographic scale, clear focal point, and purposeful motion (`prefers-reduced-motion`). Do **not** impose blanket bans on gradients, subtle blur, shadows, or brand color when they reinforce hierarchy and legibility.
- **Establish clear visual hierarchy and readable typography:** use a restrained scale with clear primary/secondary/muted contrast, constrain long-form prose to a comfortable reading measure (`~45–75ch`), align labels and values consistently, and apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to dynamic counters, prices, and numeric table columns.
- **Use consistent spacing rhythm and flat surface layering:** space elements on a consistent scale so related items group closer than separate sections; prefer whitespace, subtle borders, or dividers over nested card-in-card wrappers.
- **Design layouts to survive real content and narrow viewports:** handle long names, emails, and IDs cleanly (`min-w-0`, wrapping or intentional truncation), wrap toolbars cleanly across narrow mobile widths (`~390px`), contain wide tables in an explicit horizontal scroll container, and prevent clipped or overlapping controls.
- **Complete the full UI state anatomy:** cover default, hover/active/focus, disabled, loading (dimension-matched skeletons/pending cues), empty (clear message + next action), and error (recoverable retry/guidance) states so interfaces stay coherent beyond the happy path.
- **Maintain clear action hierarchy and theme coherence:** keep at most one primary CTA emphasis per section or form, visually distinguish destructive actions from primary actions, wire every rendered control to real behavior, and declare one consistent light/dark theme strategy with cohesive surface/border/text pairings.
- **Write concise, realistic domain copy:** use domain-grounded labels, helper text, and sample data that clarify what the user can do next.

### Don't

- **Never ship structural or decorative AI-slop:** omit unrequested KPI summary strips, fake sparklines/charts, redundant metric cards, card-in-card nesting clutter, or decorative placeholder widgets on functional screens.
- **Never ship dead or deceptive controls:** forbid no-op buttons (`onClick={() => {}}`), dead links (`href="#"`), non-working filter/search inputs, or fake status badges detached from real state.
- **Never ship placeholder copy or marketing hype:** forbid `Lorem ipsum`, `John Doe`, `Acme Corp`, generic hype (`"Supercharge your workflow"`, `"Seamless"`, `"Unlock the power of"`), or gratuitous UI emojis unless domain-requested.
- **Never compete with multiple primary CTAs in the same section or form** or style destructive actions identically to safe primary actions.
- **Never rely on fixed widths or unbreakable strings** that trigger unintended horizontal page overflow on narrow viewports.
- **Never impose blanket aesthetic bans** that strip intentional brand craft, contrast, or focal polish when it aids clarity.

## Minimal patterns

### Cohesive section header with single primary CTA, tabular numbers, and wrap-safe layout

```tsx
export function InvoiceHeader({
  invoiceCount,
  onExportCsv,
  onCreateInvoice,
}: {
  invoiceCount: number;
  onExportCsv: () => void;
  onCreateInvoice: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Invoices</h1>
        <p className="text-sm text-slate-600 tabular-nums">{invoiceCount} open records</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onExportCsv}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={onCreateInvoice}
          className="rounded-md bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          New invoice
        </button>
      </div>
    </header>
  );
}
```

### Honest collection states without card-in-card nesting

```tsx
type InvoiceItem = { id: string; customer: string; totalFormatted: string };

export function InvoiceListSection({
  status,
  items,
  onRetry,
  onCreate,
}: {
  status: 'loading' | 'error' | 'ready';
  items: readonly InvoiceItem[];
  onRetry: () => void;
  onCreate: () => void;
}) {
  if (status === 'loading') {
    return (
      <div aria-busy="true" className="space-y-2">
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

  if (items.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 p-6 text-center">
        <p className="text-sm font-medium text-slate-900">No open invoices yet</p>
        <p className="mt-1 text-sm text-slate-600">Create an invoice to track customer billing.</p>
        <button type="button" onClick={onCreate} className="mt-4 rounded-md bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white">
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

- Inspect rendered routes across narrow (`~390px`) and wide desktop viewports with long realistic content and across loading, empty, and error states ([React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md)).
- Verify zero dead controls, at most one primary CTA emphasis per section or form, `tabular-nums` alignment, and no unintended horizontal page overflow.
- Skill and sibling references: [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md), [React UI from Image](../../../.agents/skills/react-web-ui-from-image/SKILL.md), [Accessibility](accessibility.md), [Performance](performance.md), [Error Handling](error-handling.md), [Tailwind CSS](../framework-agnostic/tailwind-css.md), [Lucide React](../react-libraries/lucide-react.md), [React](../react-libraries/react.md).
