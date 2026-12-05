---
trigger: model_decision
description: "Tailwind CSS v4 guardrails: @theme tokens, @layer cascade, @container/@source, static class detection, p-/gap-/m- mechanics, and focus/motion utilities."
---

# Tailwind CSS Guardrails

## Scope and ownership

Tailwind CSS v4+ owns utility mechanics: `@theme` token mapping, `@layer` cascade rules, `@source` workspace scanning, `@container` queries, static class detection, `p-*`/`gap-*`/`m-*` spacing, `tabular-nums`, stacking (`isolate`, `z-*`), and `focus-visible:`/`motion-reduce:` utilities. Spacing/typography rhythm, UI states, contrast, and semantic HTML belong to adjacent guardrails.

Adjacent: [UI Craft](../design/ui-craft.md), [Accessibility](../design/accessibility.md), [Internationalization (i18n)](../design/i18n.md), [Performance](../engineering/performance.md).

## Guardrails

### Do

- **Use Tailwind v4 CSS-first setup and verify targets:** configure `@tailwindcss/vite` (or `@tailwindcss/postcss`) with `@import "tailwindcss";` and `@theme` tokens, check browser support ([Tailwind compatibility](https://tailwindcss.com/docs/compatibility)), and extend existing tokens ([UI Craft](../design/ui-craft.md)).
- **Declare monorepo `@source` paths and layer custom CSS:** add `@source "../packages/ui/src";` relative to entry CSS for workspace/gitignored files; place resets/custom classes in `@layer base` or `@layer components` so `@layer utilities` always wins, guarding Preflight selectively when migrating legacy prototypes.
- **Apply `p-*`/`gap-*`/`m-*` utilities by role:** use parent `flex`/`grid` + `gap-*` instead of `space-x-*`/`space-y-*` (which break on wrapping, `order-*`, or conditional items); scale container padding (`px-4 sm:px-6 lg:px-8`); reserve margins for `mx-auto`, `ms-auto`, and `scroll-mt-*` while keeping component roots margin-free ([UI Craft](../design/ui-craft.md#do)).
- **Use mobile-first breakpoints, intrinsic grids, and `@container`:** layer `sm:`/`md:`/`lg:` over unprefixed mobile utilities, use intrinsic grids (`grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]`), and use `@container` with `@sm:`/`@md:` when layout tracks parent slot width rather than viewport.
- **Apply sizing, reflow, and theming safeguards:** `tabular-nums` on aligned numbers; `flex-wrap`, `min-w-0` + `truncate`/`wrap-break-word`, `overflow-x-auto`, and `min-h-0` on `overflow-y-auto` flex/grid panes; `min-h-*` over fixed `h-*` on text-bearing controls/cards; `shrink-0` on fixed controls; `aspect-*` or explicit dimensions on media/skeletons ([Performance](../engineering/performance.md)); `min-h-dvh`/`h-dvh` over `100vh`; `pb-[env(safe-area-inset-bottom)]` on fixed bottom bars; and one dark-mode strategy (`prefers-color-scheme` vs. `@custom-variant dark`).
- **Keep class names statically detectable and resolve overrides cleanly:** map finite variants to complete literal strings, use CSS custom properties or inline `style` for continuous runtime values, extract repeated utility chains into components, and use `tailwind-merge` (`cn`) when primitives accept `className`.
- **Scope stacking and interactive states:** apply `isolate` + a small `z-10`–`z-50` scale to overlays and sticky headers; include `focus-visible:` outlines (`outline-hidden` / `outline-transparent` with `ring-*` for `forced-colors`; [Accessibility](../design/accessibility.md)) and `motion-reduce:transition-none`.

### Don't

- **Never concatenate dynamic class names** (`bg-${tone}-500` or `'text-' + size`)—Tailwind's scanner only detects complete literal strings.
- **Never fight specificity with trailing `!` overrides (`mt-4!`), arbitrary pixels (`p-[13px]`) when tokens exist, or `z-[9999]` escalations.**
- **Never write unlayered custom CSS resets/overrides or legacy `@tailwind` / `tailwind.config.*` setups** alongside Tailwind v4.
- **Never use `space-x-*` on wrapping flex rows, fixed `h-*` on text-bearing controls/cards, or `outline-none`** without a visible `focus-visible:`/`forced-colors`-safe replacement.

## Minimal patterns

### Tailwind v4 `@theme`, `@source`, `@layer base`, and `@container`

```css
/* src/index.css */
@import "tailwindcss";
@source "../packages/ui/src";

@theme {
  --color-brand: oklch(0.54 0.21 264);
}

@layer base {
  /* Keep element defaults in @layer base so @layer utilities (p-*, m-*, gap-*) still win */
  html { color-scheme: light; }
  body { margin: 0; }
}
```

```tsx
export function SlotCard({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="@container rounded-lg border border-slate-200 p-4">
      <div className="flex flex-col gap-2 @sm:flex-row @sm:items-center @sm:justify-between">
        <p className="min-w-0 truncate font-medium text-slate-900">{title}</p>
        <span className="shrink-0 text-sm text-slate-600 tabular-nums">{meta}</span>
      </div>
    </div>
  );
}
```

### Static variant lookup + runtime inline `style`

```tsx
const TONE_CLASSES = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-red-200 bg-red-50 text-red-900',
} as const;

export function ProgressBanner({ tone, percent, message }: { tone: keyof typeof TONE_CLASSES; percent: number; message: string }) {
  const clamped = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  return (
    <div className={`flex flex-col gap-2 rounded-md border p-3 ${TONE_CLASSES[tone]}`} role="status">
      <p className="text-sm font-medium">{message}</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-black/10" role="progressbar" aria-label={message} aria-valuemin={0} aria-valuemax={100} aria-valuenow={clamped}>
        <div className="h-full w-full origin-left bg-current transition-transform motion-reduce:transition-none rtl:origin-right" style={{ transform: `scaleX(${clamped / 100})` }} />
      </div>
    </div>
  );
}
```

## Verification and references

- Inspect rendered routes across narrow and wide viewports for overflow, clipping, contrast, and `focus-visible:` outlines.
- Verify production CSS bundles emit expected variant utilities with zero unlayered overrides.
- Docs: [Tailwind Theme Variables](https://tailwindcss.com/docs/theme), [Adding Custom Styles (`@layer`)](https://tailwindcss.com/docs/adding-custom-styles), [Responsive & Container Queries](https://tailwindcss.com/docs/responsive-design).
