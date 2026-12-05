---
name: ui-ux-design
description: Design and refine professional application UI/UX end to end—from UX brief, information architecture, and semantic design tokens to core UI primitives, responsive screen composition, and live browser visual critique.
---

# UI/UX Design

Turn a product prompt or existing interface into a cohesive user experience. This skill owns the **procedural design workflow**; follow declarative rules in [Tech Guardrails](../../../docs/guardrails/README.md) rather than restating them here.

## 1. Intake and UX brief

1. **Detect mode:**
   - **Existing app:** Inspect existing tokens, CSS entry (`src/index.css`), shared UI primitives, layout shell, and routes first; extend the established design language.
   - **Greenfield app:** Pair with [Create React App](../create-react-app/SKILL.md) for engineering setup, then run this workflow before building feature screens.
2. **Clarify genuine ambiguities:** Ask 1–2 concise questions if audience, aesthetic tone, or core workflows are underspecified.
3. **Draft a short UX brief:**
   - **Primary user & jobs-to-be-done:** Top 1–3 user tasks.
   - **Layout topology:** Pick the shell pattern from [references/design-system-blueprint.md](references/design-system-blueprint.md#navigation-and-layout-topology).
   - **Density & polarity:** Choose density (`airy`, `balanced`, `compact`) and theme (`light`, `dark`, `system`).
   - **Key flows & states:** Primary screens plus entry, loading, empty, error, and destructive confirmation flows.

## 2. Establish visual direction and semantic tokens

1. **Pick a domain-fit direction:** Intentional palette, typographic voice, and surface treatment.
2. **Author semantic tokens first:** Define surfaces, borders, ink hierarchy, accent/foreground, status, typography, and radius/elevation roles ([semantic-token-checklist](references/design-system-blueprint.md#semantic-token-checklist)).
3. **Wire tokens into styling:** Place tokens in `@theme` inside `src/index.css` with base rules in `@layer base` for Tailwind v4 ([Tailwind CSS](../../../docs/guardrails/frontend/libraries/tailwind-css.md)), or map into the project's native theme layer.
4. **Verify contrast upfront:** Confirm text/background pairs and focus rings meet WCAG 2.2 AA ([Accessibility](../../../docs/guardrails/frontend/design/accessibility.md)).

## 3. Build core primitives and responsive shell

1. **Core primitives (`src/shared/ui/`):** Implement only needed primitives (`Button` variants, `Input`/`Field`, `Surface`, `Badge`, `EmptyState`, `Dialog`/`Drawer`) using shared semantic tokens and size/radius scales ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)). Compose dialogs, selects, tabs, menus, popovers, and comboboxes via `@base-ui/react` ([Base UI](../../../docs/guardrails/frontend/libraries/base-ui.md)).
2. **Responsive shell:** Wire semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), consistent max-width/gutters, active-route indicators ([Routing & URL State](../../../docs/guardrails/frontend/engineering/routing-and-url-state.md)), and mobile navigation adaptation.

## 4. Compose screens and user flows

1. **Clear focal point:** Make each screen's primary task scannable above the fold; move secondary metadata and advanced filters into progressive disclosure.
2. **Complete interactive flows:** Wire real state, keyboard/focus transitions, and full state anatomy (loading, empty, filtered-empty, error, success) with realistic domain data ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md), [Accessibility](../../../docs/guardrails/frontend/design/accessibility.md)).
3. **Honest controls:** Every rendered button, link, filter, tab, and badge must reflect real state or working behavior.

## 5. Live browser visual and interaction critique

1. **Inspect locally in a real browser** (delegate to the `browser` subagent when available; otherwise list exact manual checks).
2. **Check viewports and states:** Test mobile (`~390px`), tablet (`~768px`), and desktop (`~1440px`) plus key interactive flows against [visual-and-interaction-critique-rubric](references/design-system-blueprint.md#visual-and-interaction-critique-rubric).
3. **Iterate on defects:** Fix hierarchy clutter, alignment, contrast, clipping, or awkward mobile wrapping, then re-inspect affected viewports.
4. **Verify engineering checks:** Run typecheck, lint, test, and build checks ([Verify behavior](../../../RULES.md#verify-behavior)) and report any unrun checks.
