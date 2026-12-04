---
name: create-react-app
description: Scaffold and verify a new React application aligned with Organic AI guardrails (defaulting to Vite, React 19, TypeScript, and Tailwind CSS v4, while honoring Next.js or another requested framework).
---

# Create React App

Bootstrap a new React application from an empty directory or workspace package through a verified, runnable baseline. Follow the canonical declarative rules in [Tech Guardrails](../../../docs/guardrails/README.md) and [RULES.md](../../../RULES.md) rather than inventing ad-hoc conventions.

## 1. Intake and stack decisions

Resolve only what is unspecified or ambiguous before running scaffolding commands:

1. **Target location & workspace context:** Confirm whether the app is a standalone repository or a package inside an existing monorepo (honor existing workspace tooling, lockfile, and conventions first).
2. **Framework & rendering model:** Default new SPAs to **Vite + React 19 + TypeScript + Tailwind CSS v4**. Honor **Next.js**, **TanStack Start**, or another framework when requested or required by SSR/SEO constraints.
3. **App scale & layout:** Choose the layout from [Architecture](../../../docs/guardrails/frontend/engineering/architecture.md) based on scope:
   - **1–3 routes / single-view app:** minimal `src/routes/<route>/` layout.
   - **Multi-workflow app:** Feature-First `src/{app,routes,features,shared}` layout.
4. **Open bootstrap defaults** (apply when the user has no preference):
   - **Package manager:** Detect the workspace lockfile or available tool (`pnpm`, `npm`, `bun`); keep one lockfile.
   - **Formatter:** **Prettier** (with `eslint-config-prettier`) by default, or **Biome** when requested—never both ([JavaScript](../../../docs/guardrails/shared/javascript.md)).
   - **Multi-route SPA router:** **React Router** by default, or **TanStack Router** when requested; omit a router for single-view apps ([Routing & URL State](../../../docs/guardrails/frontend/engineering/routing-and-url-state.md)).
   - **React Compiler:** Off by default unless the user explicitly opts in ([Performance](../../../docs/guardrails/frontend/engineering/performance.md)).
   - **Optional libraries:** Install strictly **on demand** per [step 5](#5-add-on-demand-capabilities). Never scaffold Storybook unprompted ([Storybook](../../../docs/guardrails/frontend/libraries/storybook.md)).

## 2. Pre-flight and official scaffold

1. Verify an active Node LTS runtime is installed and record the `engines.node` floor in `package.json` ([JavaScript](../../../docs/guardrails/shared/javascript.md)).
2. Scaffold using the framework's official CLI (for Vite SPAs: `create-vite` with the `react-ts` template; for Next.js: `create-next-app` with TypeScript and Tailwind CSS).
3. Remove unused template demo files, starter CSS, and placeholder assets before adding application code.
4. Check installed package versions against the guardrail floors (React 19 with aligned `@types/react >= 19.2`, Tailwind CSS v4+, ESLint `>= 9.22.0`, and any on-demand library floors in their respective guardrails).

## 3. Wire core config and tooling

- **Vite SPAs:** Follow [references/vite-spa-blueprint.md](references/vite-spa-blueprint.md) to configure `package.json` scripts, `vite.config.ts` (`@tailwindcss/vite`, `@/*` alias, `build.sourcemap`), `tsconfig.app.json` (`@/*` alias), `vitest.config.ts`, and `src/test/setup.ts`.
- **Other frameworks (e.g., Next.js):** Apply the framework's native bundler, PostCSS/Tailwind v4 plugin, and `@/*` path alias while preserving the same strict TypeScript, lint, cycle-check, and test verification scripts.
- **TypeScript & lint:** Apply strict `tsconfig` settings ([TypeScript](../../../docs/guardrails/shared/typescript.md)) and flat `eslint.config.ts` with React hooks, React refresh (Vite), architectural boundary rules, cycle detection, and the chosen formatter ([Architecture](../../../docs/guardrails/frontend/engineering/architecture.md), [JavaScript](../../../docs/guardrails/shared/javascript.md), [React](../../../docs/guardrails/frontend/libraries/react.md)).

## 4. Build the app shell and baseline

1. **`index.html` (or root layout):** Set `<html lang>`, viewport metadata, meaningful `<title>`, and semantic landmarks ([Accessibility](../../../docs/guardrails/frontend/design/accessibility.md), [Internationalization (i18n)](../../../docs/guardrails/frontend/design/i18n.md)).
2. **Styles (`src/index.css`):** Configure CSS-first Tailwind v4 (`@import "tailwindcss";`, `@theme` tokens, `@layer base`) and `src/shared/lib/cn.ts` ([Tailwind CSS](../../../docs/guardrails/frontend/libraries/tailwind-css.md), [UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)).
3. **Entrypoint boundary:** Keep `src/main.tsx` thin—mount `createRoot` with `<StrictMode>`, React 19 root error hooks (`onCaughtError`, `onUncaughtError`, `onRecoverableError`), and guarded `vite:preloadError` recovery, delegating providers and routing to `src/app/` ([Error Handling](../../../docs/guardrails/frontend/engineering/error-handling.md), [references/vite-spa-blueprint.md](references/vite-spa-blueprint.md)).
4. **Shared baseline primitives:** Add `src/shared/errors/appError.ts` and `src/shared/ui/ErrorBoundary.tsx` ([Error Handling](../../../docs/guardrails/frontend/engineering/error-handling.md)). When the app reads public environment variables, add `.env.example` plus `.env.development` (or dev-only defaults in `src/shared/config/env.ts`) so `vite dev` runs out of the box, and validate at startup in `src/shared/config/env.ts` ([Zod](../../../docs/guardrails/shared/zod.md), [Release & Deployment](../../../docs/guardrails/frontend/engineering/release-and-deployment.md)).
5. **Initial UI:** Implement the user's requested starting screen(s) with complete states (loading, empty, error) and domain-accurate copy—no template filler ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)). When the request calls for a custom, professionally designed interface beyond a minimal starter baseline, hand off visual direction, semantic tokens, primitives, and live visual critique to [UI/UX Design](../ui-ux-design/SKILL.md).

## 5. Add on-demand capabilities

Install and wire only the capabilities required by the user's request, following each canonical guardrail:

| Capability | Install when | Default choice | Canonical guardrail |
| --- | --- | --- | --- |
| Multi-route SPA navigation | App has 2+ routes or shareable URL state | React Router v7+ *(or TanStack Router)* | [Routing & URL State](../../../docs/guardrails/frontend/engineering/routing-and-url-state.md) / [React Router](../../../docs/guardrails/frontend/libraries/react-router.md) / [TanStack Router](../../../docs/guardrails/frontend/libraries/tanstack-router.md) |
| Remote server state | App fetches/caches remote API data | TanStack Query v5+ *(or RTK Query if Redux)* | [TanStack Query](../../../docs/guardrails/frontend/libraries/tanstack-query.md) / [RTK Query](../../../docs/guardrails/frontend/libraries/rtk-query.md) |
| Shared client UI/session state | Multiple routes/features share client state | Zustand v5+ *(or Redux Toolkit if Redux)* | [Zustand](../../../docs/guardrails/frontend/libraries/zustand.md) / [Redux Toolkit](../../../docs/guardrails/frontend/libraries/redux-toolkit.md) |
| Forms & validation | App has non-trivial forms or untrusted boundaries | React Hook Form + Zod v4+ | [React Hook Form](../../../docs/guardrails/frontend/libraries/react-hook-form.md) / [Zod](../../../docs/guardrails/shared/zod.md) |
| HTTP client | App needs shared interceptors/timeouts beyond `fetch` | Axios *(or native `fetch`)* | [Axios](../../../docs/guardrails/shared/axios.md) |
| Iconography | UI needs icons | Lucide React v1+ | [Lucide React](../../../docs/guardrails/frontend/libraries/lucide-react.md) |
| Accessible UI primitives | App needs dialogs, menus, popovers, selects, tabs, or comboboxes | `@base-ui/react` *(directly or via `shadcn/ui`)* | [Base UI](../../../docs/guardrails/frontend/libraries/base-ui.md) |
| Complex data tables | Screen needs multi-column sorting, filtering, pagination, or row selection | `@tanstack/react-table` v8+ | [TanStack Table](../../../docs/guardrails/frontend/libraries/tanstack-table.md) |
| Rich UI motion | UI needs choreographed transitions, `AnimatePresence`, or shared-element layout motion beyond CSS | `motion/react` (`<LazyMotion>`) | [Motion](../../../docs/guardrails/frontend/libraries/motion.md) |
| Multi-locale / RTL | App targets multiple locales or RTL scripts | ICU library + lazy catalogs | [Internationalization (i18n)](../../../docs/guardrails/frontend/design/i18n.md) |
| Payments & billing | App implements checkout, subscriptions, entitlements, or ads | Hosted checkout / tokenized SDK + webhook verification | [Payments & Billing](../../../docs/guardrails/product/payments-and-billing.md) |
| Public SEO & analytics | App ships crawl-critical public routes or product telemetry | SSR/prerendered metadata + consent-gated analytics wrapper | [SEO & Analytics](../../../docs/guardrails/product/seo-and-analytics.md) |
| E2E & accessibility tests | Critical cross-page journeys or a11y gates needed | Playwright + `@axe-core/playwright` | [Testing](../../../docs/guardrails/frontend/engineering/testing.md) / [Accessibility](../../../docs/guardrails/frontend/design/accessibility.md) |
| Component workshop | User explicitly requests Storybook | Storybook v9/v10+ ESM | [Storybook](../../../docs/guardrails/frontend/libraries/storybook.md) |
| Large-list virtualization | Profiled DOM/render bottleneck on large lists/tables after pagination or `content-visibility` | `@tanstack/react-virtual` v3+ *(avoid legacy `react-virtualized`)* | [TanStack Virtual](../../../docs/guardrails/frontend/libraries/tanstack-virtual.md) |

Apply [Security](../../../docs/guardrails/frontend/engineering/security.md) and [Release & Deployment](../../../docs/guardrails/frontend/engineering/release-and-deployment.md) when configuring hosting headers, SPA rewrites, auth/sessions, or service workers.

## 6. Adopt Organic AI guidance (default for standalone repos)

By default for new standalone repositories (skip only if the user opts out, or when scaffolding a package inside a monorepo that already adopts Organic AI):

1. Copy `AGENTS.md`, `RULES.md`, `docs/guardrails/`, and only applicable `.agents/` files (`rules.json`, `hooks.json`, `hooks/guardrail-gate.mjs`, `memory/README.md`, and selected skills/subagents—omitting `adopt-organic-ai` and `create-react-app` unless requested or scaffolding a monorepo) into the target repo—**omit** `docs/internal/maintenance.md` (source-only), and remove or unlink references to omitted files (such as `docs/internal/maintenance.md` or unselected skills) so zero dangling links enter the target.
2. Curate `.agents/rules.json` exclusions to match the scaffolded stack per [Technology guardrails](../../../docs/guardrails/README.md#technology-guardrails).

For adopting or upgrading Organic AI in an existing repository, use [Adopt Organic AI](../adopt-organic-ai/SKILL.md) instead.

## 7. Verification and smoke gate

Before reporting completion, verify the scaffold end to end ([Verify behavior](../../../RULES.md#verify-behavior)):

1. Add at least one focused component/app smoke test using accessible locators ([Testing](../../../docs/guardrails/frontend/engineering/testing.md)).
2. Run the project's verification scripts in order:
   - `typecheck` (`tsc --noEmit` or `tsc -b --noEmit`)
   - `lint` (`eslint .`)
   - `check:cycles` (`dpdm --no-warning --no-tree --exit-code circular:1 -T src/main.tsx`)
   - `test` (`vitest run`)
   - `build` (`vite build` or framework build) — inspect bundle output for clean splitting ([Performance](../../../docs/guardrails/frontend/engineering/performance.md))
3. Confirm the dev server starts cleanly without runtime or missing-env errors. Report any checks you could not run and why.
