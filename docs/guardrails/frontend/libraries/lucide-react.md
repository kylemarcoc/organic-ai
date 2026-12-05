---
trigger: model_decision
description: "Lucide React v1+ guardrails: tree-shakable imports, LucideIcon typing, LucideProvider defaults, nonScalingStroke, and DynamicIcon (>= 0.471.0) tradeoffs."
---

# Lucide React Guardrails

## Scope and ownership

Lucide React owns UI iconography (action, navigation, status glyphs) when no other icon set is standardized; interactive control semantics, sizing/color tokens, and RTL icon mirroring belong to adjacent guardrails.

Adjacent: [Accessibility](../design/accessibility.md), [Tailwind CSS](tailwind-css.md), [Internationalization (i18n)](../design/i18n.md), [Performance](../engineering/performance.md).

## Guardrails

### Do

- **Use static named imports:** `import { Search, X } from 'lucide-react'` for ESM tree-shaking (or direct subpath imports if bundler config requires).
- **Prefer a finite `Record<Key, LucideIcon>` map for data-driven icons:** reserve `DynamicIcon` from `lucide-react/dynamic` (`lucide-react >= 0.471.0`) strictly for unbounded runtime icon names (CMS/DB catalogs), weighing bundle and SSR tradeoffs.
- **Type icon props and wrappers with `LucideIcon` / `LucideProps`:** avoid loose `React.ComponentType<any>` types and verify exports against installed `.d.ts` ([TypeScript](../../shared/typescript.md#do)).
- **Style consistently with `lucide-react v1+` APIs:** inherit `currentColor`, size via Tailwind `size-* shrink-0` (never mix `size` prop with `w-*`/`h-*`), configure shared defaults (`strokeWidth`, `size`, `color`) with `LucideProvider` (`v1+`), and use `nonScalingStroke` (`v1+`) for constant stroke thickness.
- **Keep icons inside semantic controls per [Accessibility](../design/accessibility.md#do):** wrap clickable icons in `<button>`/`<a href>`, pair status icons with visible/`sr-only` text, and rely on `lucide-react v1+` setting `aria-hidden="true"` by default when no label prop is passed (keep `aria-hidden="true"` explicit on custom SVGs).

### Don't

- **Never use namespace or full-catalog imports** (`import * as Icons from 'lucide-react'`, `import { icons } from 'lucide-react'`)—they defeat tree-shaking.
- **Never mix mismatched icon sets, inconsistent stroke weights, or multi-color illustrations** in Lucide slots.
- **Never import removed `v0.x` APIs or brand logos in `v1+`:** removed trademarked brand icons (use Simple Icons instead), removed aliases (`AlertTriangle`, `CheckCircle2`), and removed `absoluteStrokeWidth` (use `nonScalingStroke`).

## Minimal patterns

### `v1+` icon action + typed `Record<StatusTone, LucideIcon>` map

```tsx
import { CircleCheck, Info, Plus, TriangleAlert, type LucideIcon } from 'lucide-react';

const STATUS_ICONS: Record<'success' | 'warning' | 'info', LucideIcon> = {
  success: CircleCheck,
  warning: TriangleAlert,
  info: Info,
};

export function StatusAction({ tone, label, onCreate }: { tone: 'success' | 'warning' | 'info'; label: string; onCreate: () => void }) {
  const Icon = STATUS_ICONS[tone];
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-sm">
        {/* lucide-react v1+ sets aria-hidden="true" by default when no label prop is passed */}
        <Icon className="size-4 shrink-0" />
        <span>{label}</span>
      </span>
      <button type="button" aria-label="New item" onClick={onCreate} className="inline-flex size-11 items-center justify-center rounded-md">
        <Plus className="size-4 shrink-0" />
      </button>
    </div>
  );
}
```

## Verification and references

- Inspect `vite build` output to confirm only imported icons bundle rather than the full `lucide-react` catalog.
- Verify icon-only controls pass keyboard navigation and `@axe-core/playwright` accessible-name checks ([Accessibility](../design/accessibility.md)).
- Docs: [Lucide React Guide](https://lucide.dev/guide/packages/lucide-react), [Lucide DynamicIcon](https://lucide.dev/guide/packages/lucide-react#dynamic-icon), [Lucide Releases](https://github.com/lucide-icons/lucide/releases).
