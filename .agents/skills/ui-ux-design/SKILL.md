---
name: ui-ux-design
description: Design and refine professional application UI/UX end to end—from UX brief, information architecture, and semantic design tokens to core UI primitives, responsive screen composition, and live browser visual critique.
---

# UI/UX Design

Turn a product prompt or existing interface into a cohesive, intentional user experience. This skill owns the **procedural design workflow**; follow the canonical declarative rules in [UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md), [Accessibility](../../../docs/guardrails/frontend/design/accessibility.md), [Tailwind CSS](../../../docs/guardrails/frontend/libraries/tailwind-css.md), [Lucide React](../../../docs/guardrails/frontend/libraries/lucide-react.md), [Base UI](../../../docs/guardrails/frontend/libraries/base-ui.md), optional [Motion](../../../docs/guardrails/frontend/libraries/motion.md), [Performance](../../../docs/guardrails/frontend/engineering/performance.md), and [Internationalization (i18n)](../../../docs/guardrails/frontend/design/i18n.md) rather than restating them here.

## 1. Intake and UX brief

Before writing JSX or CSS, align on the design context and keep the brief concise:

1. **Detect mode:**
   - **Existing app:** Inspect existing design tokens, CSS entry (`src/index.css` or equivalent), shared UI primitives, layout shell, and routes first. Extend the established design language instead of introducing a conflicting theme.
   - **Greenfield app:** If scaffolding from scratch, pair with [Create React App](../create-react-app/SKILL.md) for engineering setup, then run this workflow before building feature screens.
2. **Clarify only genuine ambiguities:** If target audience, aesthetic tone, or core workflows are underspecified, ask 1–2 concise questions before committing to a direction.
3. **Draft a short UX brief** (internal or shared with the user for multi-screen work):
   - **Primary user & jobs-to-be-done:** Top 1–3 tasks users must complete without friction.
   - **Information architecture & navigation topology:** Select the shell pattern that fits the app's route count and workflow depth using [references/design-system-blueprint.md](references/design-system-blueprint.md#navigation-and-layout-topology).
   - **Information density & polarity:** Choose the density tier (`airy`, `balanced`, or `compact`) and theme polarity (`light`, `dark`, or `system`) appropriate to the domain.
   - **Key flows & states:** List the primary screens plus their entry, empty, loading, error, and confirmation/destructive flows.

## 2. Establish visual direction and semantic tokens

Define the visual system **before** styling individual screens so cohesion is structural rather than accidental:

1. **Choose a domain-fit aesthetic direction:** Pick an intentional palette, typographic voice, and surface treatment that match the domain (avoid generic boilerplate defaults unless they genuinely fit the brand).
2. **Author semantic tokens first:** Define roles (surfaces, borders, ink hierarchy, brand accent + foreground, semantic status, typography, and radius/elevation) rather than scattering raw hex or utility values ([references/design-system-blueprint.md](references/design-system-blueprint.md#semantic-token-checklist)).
3. **Wire tokens into the styling layer:** For Tailwind CSS v4 apps, place tokens in `@theme` inside `src/index.css` and keep base rules in `@layer base` ([Tailwind CSS](../../../docs/guardrails/frontend/libraries/tailwind-css.md)); for other styling systems, map the same semantic roles into the project's native theme mechanism.
4. **Verify contrast upfront:** Confirm foreground/background pairs and focus indicators meet WCAG 2.2 AA contrast thresholds before building components ([Accessibility](../../../docs/guardrails/frontend/design/accessibility.md)).

## 3. Build core primitives and responsive shell

Create a small, reusable foundation before assembling feature views:

1. **Core primitives (`src/shared/ui/` or target convention):** Implement only the primitives the app actually needs—typically `Button` (clear `primary`, `secondary`, `ghost`, `destructive` variants), `Input`/`Field`, `Surface`/`Section`, `Badge`, `EmptyState`, and `Dialog`/`Drawer`—backed by the semantic tokens and a shared height/padding/radius scale ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)). Whenever the UX brief includes dialogs, selects, tabs, menus, popovers, or comboboxes, install and compose `@base-ui/react` subpaths (and set `isolation: isolate` on `#root`) rather than falling back to ad-hoc native `<dialog>`/`<select>` or button-group wrappers ([Base UI](../../../docs/guardrails/frontend/libraries/base-ui.md)).
2. **Responsive app shell:** Wire semantic landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`), consistent page-shell max-widths and horizontal gutters, active-route indicators ([Routing & URL State](../../../docs/guardrails/frontend/engineering/routing-and-url-state.md)), and the mobile navigation adaptation (collapsible drawer, sheet, or compact bottom bar).

## 4. Compose screens and user flows

Build screens from the UX brief and primitives:

1. **Lead with a clear focal point:** Make each screen's primary task or answer immediately scannable above the fold; move secondary metadata, bulk controls, or advanced filters into progressive disclosure (drawers, tabs, popovers, or expandable sections).
2. **Design complete flows, not static mockups:** Wire real interactive state, keyboard/focus transitions, and full state anatomy (loading, empty, filtered-empty, error, and success feedback) using realistic domain data ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md), [Accessibility](../../../docs/guardrails/frontend/design/accessibility.md)).
3. **Keep navigation and actions honest:** Every rendered button, link, filter, tab, and status indicator must reflect real state or working behavior.

## 5. Live browser visual and interaction critique

Static checks alone cannot catch visual hierarchy, alignment, or responsive layout defects. Before finishing:

1. **Run the app locally** and inspect the rendered routes in a real browser (delegate live visual inspection to the `browser` subagent when available; if no browser runner is available, document the exact manual checks to run).
2. **Inspect across viewports and states:** Check narrow mobile (`~390px`), tablet (`~768px`), and desktop (`~1440px`) viewports, plus key interactive flows (form submit, modal open/close, empty/loading/error states) against the critique rubric in [references/design-system-blueprint.md](references/design-system-blueprint.md#visual-and-interaction-critique-rubric).
3. **Iterate on defects:** Fix hierarchy clutter, misaligned controls, contrast issues, text clipping, or awkward mobile wrapping, then re-inspect the affected viewport(s) to confirm the fix.
4. **Run engineering verification:** Run the repository's typecheck, lint, test, and build checks ([Verify behavior](../../../RULES.md#verify-behavior)) and report any checks you could not run.
