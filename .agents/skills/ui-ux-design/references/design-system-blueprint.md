# Design System & Critique Blueprint

On-demand reference for [UI/UX Design](../SKILL.md). Declarative rules live in [UI Craft](../../../../docs/guardrails/frontend/design/ui-craft.md), [Accessibility](../../../../docs/guardrails/frontend/design/accessibility.md), and [Tailwind CSS](../../../../docs/guardrails/frontend/libraries/tailwind-css.md).

## Navigation and layout topology

| Topology | Best for | Desktop structure | Mobile (`~390px`) adaptation |
| --- | --- | --- | --- |
| **Single-view focused** | Calculators, generators, focused tools (1–3 routes) | Centered shell (`max-w-3xl`–`max-w-5xl`), slim top bar + primary utility action | Stacked header + single-column content |
| **Top navigation bar** | Consumer apps, docs, lightweight SaaS (3–6 sections) | Sticky top bar (`h-14`–`h-16`) with logo, nav links, trailing controls | Compact top bar + slide-over drawer (or bottom tab bar for 3–5 destinations) |
| **Sidebar workspace** | Dashboards, admin tools, multi-module apps (6+ sections) | Collapsible left sidebar (`240px`–`264px`) + scrollable `<main>` | Off-canvas drawer from top bar button |
| **Master-detail split** | Inboxes, issue trackers, editors, catalogs | Fixed/resizable list pane (`300px`–`380px`) + detail workspace | List-first view navigating to full-width detail with back action |

### Information density tiers

- **Airy / editorial:** Consumer, onboarding, reading, marketing—generous gaps, wide card padding, spacious line-height, fewer simultaneous controls.
- **Balanced SaaS (default):** Everyday CRUD/settings workflows—clear grouping, comfortable targets, moderate density.
- **Compact workbench:** Ledgers, analytics, ops consoles—tighter rhythm, scannable tables, keyboard shortcuts, progressive disclosure for secondary metadata.

## Semantic token checklist

- **Surfaces:** `canvas` (page), `surface` (cards/panels), `surface-muted` (wells, headers, hover fills).
- **Borders:** `border` (dividers/inputs), `border-strong` (hover/active outlines).
- **Ink:** `ink-primary` (headings/body), `ink-secondary` (labels), `ink-muted` (metadata/placeholders, WCAG AA legible).
- **Accent:** `accent`, `accent-hover`, `accent-foreground` (verified contrast on `accent`), `accent-soft` (badges/active nav).
- **Status:** `success`, `warning`, `danger`, `info` (each paired with legible tint + ink).
- **Type & scale:** UI sans + optional monospace stack; restrained radii (`sm`, `md`, `lg`) and elevation (`none`, `sm`, `md`).

### Minimal Tailwind CSS v4 `@theme` starter

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  --color-canvas: oklch(0.985 0.004 250);
  --color-surface: oklch(1 0 0);
  --color-surface-muted: oklch(0.955 0.008 250);
  --color-border: oklch(0.89 0.01 250);
  --color-ink-primary: oklch(0.2 0.015 250);
  --color-ink-secondary: oklch(0.42 0.015 250);
  --color-ink-muted: oklch(0.51 0.014 250);
  --color-accent: oklch(0.52 0.19 255);
  --color-accent-hover: oklch(0.46 0.19 255);
  --color-accent-foreground: oklch(0.99 0 0);
  --color-danger: oklch(0.55 0.21 25);
  --color-success: oklch(0.54 0.15 150);
  --color-warning: oklch(0.65 0.16 75);
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
}
```

## Visual and interaction critique rubric

Run during [Step 5](../SKILL.md#5-live-browser-visual-and-interaction-critique) across `~390px`, `~768px`, and `~1440px`:

1. **First-impression hierarchy:** Purpose and primary action clear within 3 seconds; at most one dominant focal area per section.
2. **Consistency:** Buttons, inputs, tabs, and cards share heights, paddings, radii, and borders across views.
3. **Spacing & surface restraint:** Whitespace groups content without card-in-card clutter, cramped labels, or uneven gutters.
4. **Legibility & contrast:** Body, muted metadata, badges, and focus rings stay clearly legible in the active theme.
5. **Responsive & real-data fit:** Long strings/numbers wrap or scroll cleanly with zero unintended horizontal overflow or clipping.
6. **Interactive & async states:** Tab/Shift+Tab/Escape, active nav indicators, validation, loading, empty, and error states work cleanly.
