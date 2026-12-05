---
name: create-react-app
description: Scaffold and verify a new React application aligned with Organic AI guardrails (defaulting to Vite, React 19, TypeScript, and Tailwind CSS v4, while honoring Next.js or another requested framework).
---

# Create React App

Bootstrap a new React app through a verified, runnable baseline following [Tech Guardrails](../../../docs/guardrails/README.md) and [RULES.md](../../../RULES.md).

## 1. Intake and stack decisions

Resolve only genuine ambiguities before scaffolding:

1. **Workspace context:** Standalone repo or monorepo package (honor existing workspace tooling, lockfile, and conventions first).
2. **Framework:** Default SPAs to **Vite + React 19 + TypeScript + Tailwind CSS v4**; honor **Next.js**, **TanStack Start**, or another requested/SSR-required framework.
3. **Layout ([Architecture](../../../docs/guardrails/frontend/engineering/architecture.md)):** `src/routes/<route>/` for 1–3 routes; Feature-First `src/{app,routes,features,shared}` for multi-workflow apps.
4. **Open defaults** (when unspecified):
   - **Package manager:** Match workspace lockfile or available tool (`pnpm`, `npm`, `bun`); keep one lockfile.
   - **Formatter:** **Prettier** (`eslint-config-prettier`) by default, or **Biome** when requested—never both ([JavaScript](../../../docs/guardrails/shared/javascript.md)).
   - **Router:** **React Router** (or **TanStack Router** when requested) for 2+ routes; none for single-view apps ([Routing & URL State](../../../docs/guardrails/frontend/engineering/routing-and-url-state.md)).
   - **React Compiler:** Off unless explicitly requested ([Performance](../../../docs/guardrails/frontend/engineering/performance.md)).
   - **Optional libraries:** Install strictly on demand per [step 5](#5-add-on-demand-capabilities).

## 2. Pre-flight and official scaffold

1. Verify an active Node LTS runtime and set `engines.node` in `package.json` ([JavaScript](../../../docs/guardrails/shared/javascript.md)).
2. Scaffold via official CLI (`create-vite` `react-ts` template for Vite SPAs; `create-next-app` with TS + Tailwind for Next.js).
3. Delete starter demo files, sample CSS, and placeholder assets before writing app code.
4. Confirm version floors: React 19 + aligned `@types/react >= 19.2`, Tailwind CSS v4+, ESLint `>= 9.22.0`, and library floors in each guardrail.

## 3. Wire core config and tooling

- **Vite SPAs:** Follow [references/vite-spa-blueprint.md](references/vite-spa-blueprint.md) for `package.json` scripts, `vite.config.ts`, `tsconfig.app.json` (`@/*`), `vitest.config.ts`, and `src/test/setup.ts`.
- **Other frameworks (e.g., Next.js):** Use native bundler/Tailwind v4 plugin and `@/*` alias while keeping the same typecheck, lint, cycle-check, and test scripts.
- **TS & lint:** Apply strict `tsconfig` ([TypeScript](../../../docs/guardrails/shared/typescript.md)) and flat `eslint.config.ts` with React hooks, React refresh (Vite), architectural boundaries, cycle checks, and the chosen formatter ([Architecture](../../../docs/guardrails/frontend/engineering/architecture.md), [JavaScript](../../../docs/guardrails/shared/javascript.md), [React](../../../docs/guardrails/frontend/libraries/react.md)).

## 4. Build the app shell and baseline

1. **`index.html` / root layout:** Set `<html lang>`, viewport, meaningful `<title>`, and semantic landmarks ([Accessibility](../../../docs/guardrails/frontend/design/accessibility.md), [i18n](../../../docs/guardrails/frontend/design/i18n.md)).
2. **Styles (`src/index.css`):** CSS-first Tailwind v4 (`@import "tailwindcss";`, `@theme`, `@layer base`) and `src/shared/lib/cn.ts` ([Tailwind CSS](../../../docs/guardrails/frontend/libraries/tailwind-css.md), [UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)).
3. **Entrypoint (`src/main.tsx`):** Keep thin—`<StrictMode>`, React 19 root error hooks (`onCaughtError`, `onUncaughtError`, `onRecoverableError`), and guarded `vite:preloadError` recovery, delegating providers/routing to `src/app/` ([Error Handling](../../../docs/guardrails/frontend/engineering/error-handling.md), [vite-spa-blueprint.md](references/vite-spa-blueprint.md)).
4. **Shared primitives:** Add `src/shared/errors/appError.ts` and `src/shared/ui/ErrorBoundary.tsx`. If public env vars are used, add `.env.example` + `.env.development` (or dev defaults) and validate once at startup in `src/shared/config/env.ts` ([Zod](../../../docs/guardrails/shared/zod.md), [Release & Deployment](../../../docs/guardrails/frontend/engineering/release-and-deployment.md)).
5. **Initial UI:** Implement requested starting screens with loading, empty, and error states and domain copy—no filler ([UI Craft](../../../docs/guardrails/frontend/design/ui-craft.md)). For bespoke visual design beyond a starter baseline, hand off to [UI/UX Design](../ui-ux-design/SKILL.md).

## 5. Add on-demand capabilities

Install and wire only capabilities required by the request using the stack defaults and single-owner rules in [Technology guardrails](../../../docs/guardrails/README.md#technology-guardrails) and [State and data ownership](../../../docs/guardrails/README.md#state-and-data-ownership):

- **Critical-journey E2E / a11y:** Add Playwright + `@axe-core/playwright` when cross-page journeys or automated a11y gates are needed ([Testing](../../../docs/guardrails/frontend/engineering/testing.md), [Accessibility](../../../docs/guardrails/frontend/design/accessibility.md)).
- **Optional libraries:** Never mix competing owners (Zustand+TanStack Query vs Redux Toolkit+RTK Query; React Router vs TanStack Router); adopt `@tanstack/react-virtual` only after profiling a DOM bottleneck; scaffold [Storybook](../../../docs/guardrails/frontend/libraries/storybook.md) only when explicitly requested.
- **Hosting, auth, and product domains:** Apply [Security](../../../docs/guardrails/frontend/engineering/security.md) and [Release & Deployment](../../../docs/guardrails/frontend/engineering/release-and-deployment.md) for headers/rewrites/auth/SW, and opt into `product/` guardrails only for billing or crawl-critical public SEO/analytics.

## 6. Adopt Organic AI guidance (default for standalone repos)

For new standalone repos (skip if opted out or inside a monorepo that already adopted Organic AI):

1. Copy `AGENTS.md`, `RULES.md`, `docs/guardrails/`, and applicable `.agents/` files (`rules.json`, `hooks.json`, `hooks/guardrail-gate.mjs`, `memory/README.md`, selected skills/subagents—omitting `adopt-organic-ai` and `create-react-app` unless requested/monorepo). Always **omit** `docs/internal/maintenance.md` (source-only) and remove references to omitted files so zero dangling links enter the target.
2. Curate `.agents/rules.json` exclusions to match the scaffolded stack ([Technology guardrails](../../../docs/guardrails/README.md#technology-guardrails)).

For existing repositories, use [Adopt Organic AI](../adopt-organic-ai/SKILL.md).

## 7. Verification and smoke gate

Verify end to end ([Verify behavior](../../../RULES.md#verify-behavior)):

1. Add at least one focused component/app smoke test using accessible locators ([Testing](../../../docs/guardrails/frontend/engineering/testing.md)).
2. Run the project's verification scripts in order: `typecheck`, `lint`, `check:cycles`, `test`, and `build` (e.g., on Vite SPAs: `tsc -b --noEmit`, `eslint .`, `dpdm --no-warning --no-tree --exit-code circular:1 -T src/main.tsx`, `vitest run`, and `vite build`—verifying clean chunk splitting per [Performance](../../../docs/guardrails/frontend/engineering/performance.md)).
3. Confirm the dev server starts cleanly without runtime or missing-env errors. Report any unrun checks and why.
