# Design System & Critique Blueprint

On-demand reference for [UI/UX Design](../SKILL.md). Declarative UI, accessibility, and Tailwind rules remain in [UI Craft](../../../../docs/guardrails/frontend/design/ui-craft.md), [Accessibility](../../../../docs/guardrails/frontend/design/accessibility.md), and [Tailwind CSS](../../../../docs/guardrails/frontend/libraries/tailwind-css.md).

## Navigation and layout topology

Pick the simplest shell that matches route count and task depth:

| Topology | Best for | Desktop structure | Mobile (`~390px`) adaptation |
| --- | --- | --- | --- |
| **Single-view focused** | Calculators, generators, converters, focused single-workflow tools (1–3 routes) | Centered shell (`max-w-3xl`–`max-w-5xl`), slim top bar with brand + primary utility action | Stacked header + single-column content |
| **Top navigation bar** | Consumer apps, marketing/docs, lightweight SaaS (3–6 top-level sections) | Sticky top bar (`h-14`–`h-16`) with logo, horizontal nav links, trailing utility/account controls | Compact top bar + slide-over menu drawer (or bottom tab bar for 3–5 core destinations) |
| **Sidebar workspace** | Dashboards, admin tools, multi-module productivity apps (6+ sections or nested groups) | Collapsible left sidebar (`240px`–`264px`) + scrollable `<main>` with sticky subheader | Off-canvas drawer triggered from top bar button |
| **Master-detail split** | Inboxes, issue trackers, editors, catalog browsers | Resizable or fixed list pane (`300px`–`380px`) + detail workspace pane | List-first view navigating into full-width detail view with clear back navigation |

### Information density tiers

- **Airy / editorial:** Consumer tools, onboarding, reading, marketing—generous section gaps, wider card padding, spacious line-height, fewer simultaneous controls.
- **Balanced SaaS (default):** Everyday web apps, settings, CRUD workflows—clear grouping, comfortable click/touch targets, moderate data density.
- **Compact workbench:** Financial ledgers, analytics, developer/ops consoles—tighter vertical rhythm, scannable tables, keyboard shortcuts, and explicit progressive disclosure for secondary metadata.

## Semantic token checklist

Define semantic roles before writing feature components so theme updates stay centralized:

- **Surfaces:** `canvas` (page background), `surface` (primary cards/panels), `surface-muted` (subtle wells, table headers, hover fills).
- **Borders:** `border` (default dividers/inputs), `border-strong` (emphasized hover/active outlines).
- **Ink (text):** `ink-primary` (headings/body), `ink-secondary` (supporting labels), `ink-muted` (metadata/placeholders, still WCAG AA legible).
- **Brand accent:** `accent`, `accent-hover`, `accent-foreground` (verified contrast on `accent`), `accent-soft` (tinted badges/active nav backgrounds).
- **Semantic status:** `success`, `warning`, `danger`, `info` (each paired with a legible surface tint and foreground ink).
- **Typography & scale:** Display/UI font stack, optional monospace stack for IDs/code, plus a small restrained radius scale (`sm`, `md`, `lg`) and elevation scale (`none`, `sm`, `md`).

### Minimal Tailwind CSS v4 `@theme` starter

```css
/* src/index.css */
@import "tailwindcss";

@theme {
  /* Palette (replace with domain-fit values) */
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

  /* Typography */
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  /* Radii */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
}
```

## Visual and interaction critique rubric

Use this pass during [Step 5](../SKILL.md#5-live-browser-visual-and-interaction-critique) across `~390px`, `~768px`, and `~1440px`:

1. **First-impression hierarchy:** Can a first-time user identify the page's purpose and primary action within 3 seconds? Is there at most one dominant focal area per section?
2. **Visual consistency:** Do buttons, inputs, tabs, and cards share the same heights, paddings, radii, and border treatments across views?
3. **Spacing & surface restraint:** Is whitespace doing the grouping work without card-in-card clutter, cramped labels, or uneven gutters?
4. **Legibility & contrast:** Are body text, muted metadata, badges, and focus rings clearly legible in the active theme?
5. **Responsive & real-data resilience:** Do long names, emails, numbers, and narrow mobile widths wrap or scroll cleanly with zero unintended horizontal page overflow or clipped text?
6. **Interactive & async completeness:** Do Tab/Shift+Tab/Escape, active nav indicators, form validation, loading, empty, and error states all look intentional and work cleanly?
