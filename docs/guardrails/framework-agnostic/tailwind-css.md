# Tailwind CSS Guardrails

## Scope and ownership

Tailwind CSS owns utility-based styling, design token mapping (`@theme`), static class detection, numeric alignment (`tabular-nums`), responsive breakpoints, and interaction state utilities (`hover:`, `focus-visible:`, `motion-reduce:`). Cross-cutting visual hierarchy, spacing rhythm, UI state anatomy, action/copy honesty, and anti-AI-slop defaults live in [UI Craft](../foundations/ui-craft.md); semantic HTML belongs to [Accessibility](../foundations/accessibility.md); and runtime state belongs to React or state stores.

## Guardrails

### Do

- **Check the installed Tailwind major and browser targets first.** For Tailwind v4+, use CSS-first `@import "tailwindcss";` and `@theme` tokens instead of legacy Tailwind v3 `@tailwind base`/`components`/`utilities` directives or `tailwind.config.*` scaffolding; preserve `tailwind.config.*` (plus v3 utilities such as `bg-gradient-to-r` and `break-words`) only when extending an existing unmigrated v3 codebase ([Tailwind compatibility](https://tailwindcss.com/docs/compatibility)).
- **Reuse existing tokens and express intentional craft via `@theme`:** follow existing design tokens when extending an app, or define deliberate `@theme` color/type tokens and `motion-reduce:` transitions on greenfield surfaces without blanket bans on gradients, blur, or shadows ([UI Craft](../foundations/ui-craft.md)).
- **Enforce numeric alignment, overflow utilities, and one dark-mode strategy:** apply `tabular-nums` to aligned metrics and numeric columns, wrap toolbars cleanly (`flex-wrap`, `min-w-0`), pair `min-w-0` with `truncate` / v4 `wrap-break-word` (v3: `break-words`) plus `overflow-x-auto` on wide tables for narrow mobile widths (`~390px`), and declare one explicit dark-mode strategy (`prefers-color-scheme` vs. v4 `@custom-variant dark` / v3 `darkMode: 'class'`) rather than mixing both ([UI Craft](../foundations/ui-craft.md)).
- **Keep every generated class name statically detectable.** Map finite variants (`tone`, `size`, `status`) to complete literal class strings in a lookup object.
- **Use CSS custom properties or inline `style` for truly dynamic runtime values** (such as computed widths, percentages, or coordinates) when finite tokens do not fit.
- **Register shared workspace source paths in monorepos:** in Tailwind v4+, paths in `@source "../packages/ui/src";` resolve relative to the CSS file declaring them and explicitly pull in paths otherwise skipped by `.gitignore` (such as built package outputs); in Tailwind v3, list package globs in `content`.
- **Extract repeated multi-utility patterns into shared components** rather than copy-pasting long utility chains across features, and use `tailwind-merge` (e.g., a `cn` helper) when reusable primitives accept caller `className` overrides so utility conflicts resolve deterministically.
- **Give media and loading skeletons explicit dimensions or `aspect-*` utilities** (`aspect-video`, `aspect-square`, fixed `h-*`/`w-*`) so late-loading content does not trigger layout shift (`CLS <= 0.1`).
- **Include visible keyboard focus (`focus-visible:`) and `motion-reduce:` support** on interactive controls and transitions (note: Tailwind v4 sets `--tw-outline-style: solid` for `focus-visible:outline-2`, whereas Tailwind v3 requires pairing `focus-visible:outline` with `focus-visible:outline-2`).
- **Guard Preflight when migrating standalone prototypes** that must preserve legacy styles pixel-for-pixel—import Tailwind theme and utilities selectively or scope resets instead of clobbering existing layout rules ([Prototype migration](../../../.agents/skills/react-web-engineering/references/prototype-migration.md#convert-an-html-template)).

### Don't

- **Never concatenate dynamic class names** (`bg-${tone}-500` or `'text-' + size`)—Tailwind's scanner only detects complete class candidates in source text.
- **Never fight Tailwind specificity with scattered `!important` (`!`) overrides** or arbitrary pixel values when a theme token exists.
- **Never hide focus outlines (`outline-none`) or style interactive buttons/links without a clear `focus-visible:` ring.**
- **Never add card-in-card utility clutter, unrequested decorative widgets, dead styled links (`href="#"`), or placeholder copy**—follow [UI Craft](../foundations/ui-craft.md) for surface restraint, CTA hierarchy, and domain copy defaults.

## Minimal patterns

### Complete class lookup map + CSS custom property for dynamic width

```tsx
import type { CSSProperties } from 'react';

export type BannerTone = 'info' | 'warning' | 'danger';

const TONE_CLASSES: Record<BannerTone, string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-red-200 bg-red-50 text-red-900',
};

export function ProgressBanner({
  tone,
  percent,
  message,
  onDismiss,
}: {
  tone: BannerTone;
  percent: number;
  message: string;
  onDismiss?: () => void;
}) {
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;

  return (
    <div className={`rounded-md border p-3 ${TONE_CLASSES[tone]}`} role="status">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{message}</p>
        {onDismiss && (
          /* On Tailwind v3, also add focus-visible:outline so outline-style is not none */
          <button
            type="button"
            onClick={onDismiss}
            className="rounded px-2 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            Dismiss
          </button>
        )}
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10"
        role="progressbar"
        aria-label={message}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
      >
        <div
          className="h-full bg-current transition-[width] motion-reduce:transition-none"
          style={{ width: `${clamped}%` } satisfies CSSProperties}
        />
      </div>
    </div>
  );
}
```

### Cohesive header with single primary CTA, `tabular-nums`, and responsive wrap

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
        {/* On Tailwind v3, also add focus-visible:outline so outline-style is not none */}
        <button
          type="button"
          onClick={onExportCsv}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 motion-reduce:transition-none"
        >
          Export CSV
        </button>
        {/* `bg-linear-to-r` requires Tailwind v4+ (use `bg-gradient-to-r` + `focus-visible:outline` on v3) */}
        <button
          type="button"
          onClick={onCreateInvoice}
          className="rounded-md bg-linear-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 motion-reduce:transition-none"
        >
          New invoice
        </button>
      </div>
    </header>
  );
}
```

## Verification and references

- Inspect rendered routes across narrow and wide viewports for overflow, clipping, contrast, and focus rings ([React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md)).
- Verify production CSS bundles contain expected variant utilities and zero unused overrides.
- Skill and sibling references: [UI Craft](../foundations/ui-craft.md), [Accessibility](../foundations/accessibility.md), [React, Hooks, and Tailwind CSS](../../../.agents/skills/react-web-engineering/references/react-and-tailwind.md), [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md), [React UI from Image](../../../.agents/skills/react-web-ui-from-image/SKILL.md).
- Maintainer docs: [Tailwind theme variables](https://tailwindcss.com/docs/theme), [Class detection](https://tailwindcss.com/docs/detecting-classes-in-source-files), [Responsive design](https://tailwindcss.com/docs/responsive-design), [Tailwind compatibility](https://tailwindcss.com/docs/compatibility).
