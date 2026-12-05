# Tech Guardrails

Actionable guardrails organized by scope so stack-agnostic rules stay cleanly separated from frontend concerns and optional product domains: `shared/`, `frontend/` (`engineering/`, `design/`, `libraries/`), and `product/` (leaving room for `backend/` without renaming existing paths). When extending an existing codebase, follow the target repository's established framework, tooling, conventions, and lockfile first ([AGENTS.md](../../AGENTS.md#react-projects)).

## Technology guardrails

`Default paths` below reflect the default [Feature-First layout](frontend/engineering/architecture.md#reference-feature-first-layout-and-dependency-flow); when extending an existing repository or using an alternate layout (1–3 route apps, FSD, Clean/Hexagonal, or monorepos), follow the target repository's established paths first. New React SPAs default to **Vite**, **React 19**, **TypeScript**, and **Tailwind CSS v4** (adding **React Router** or **TanStack Router** when multi-route; honor Next.js or another framework when chosen or already present). Install optional stack libraries **on demand** rather than upfront. Antigravity loads each guardrail doc on demand via [.agents/rules.json](../../.agents/rules.json) (`trigger: model_decision` + `description:` in YAML frontmatter) so activation stays layout-agnostic and context-lean across IDE and subagent turns, while [.agents/hooks.json](../../.agents/hooks.json) enforces reading applicable active guardrails before writing implementation plans or editing code (`PreToolUse`). Exclude unused guardrails (such as `axios.md`, `storybook.md`, or `i18n.md` for single-locale apps—while keeping `<html lang>` and native `Intl.*` formatting) in `.agents/rules.json` per target repo to keep rule context lean; by default `.agents/rules.json` excludes `redux-toolkit.md`, `rtk-query.md` (swap `zustand.md` and `tanstack-query.md` into `exclude` and remove the Redux pair when adopting Redux), `tanstack-router.md` (swap `react-router.md` into `exclude` and remove `tanstack-router.md` when adopting TanStack Router), `tanstack-table.md`, `tanstack-virtual.md`, and `motion.md` (opt in when adopting those libraries), as well as optional product guardrails (`payments-and-billing.md`, `seo-and-analytics.md`, opted in when needed).

### Shared (`shared/`)

Stack-agnostic languages and cross-stack libraries reusable across frontend and backend repositories:

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| JavaScript | Modern ECMAScript runtime semantics (ES2015–ES2026), ESM hygiene, async/cancellation, immutability, collections, target/Baseline compatibility | `**/*.{js,mjs,cjs}`, `package.json` | [shared/javascript.md](shared/javascript.md) |
| TypeScript | Static types, strictness, file extensions, type narrowing | `**/*.{ts,tsx}`, `tsconfig*.json` | [shared/typescript.md](shared/typescript.md) |
| Zod | Runtime validation & type inference at untrusted/external boundaries | `src/features/*/schemas/**`, `src/shared/config/env.ts`, `src/shared/schemas/**` | [shared/zod.md](shared/zod.md) |
| Axios | Shared HTTP client, timeouts, `AbortSignal` cancellation, error mapping | `src/shared/api/**`, `src/features/*/api/**` | [shared/axios.md](shared/axios.md) |

### Frontend engineering (`frontend/engineering/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Architecture | Feature-first boundaries, one-way dependency DAG, thin routes, per-file cohesion & content boundaries, hook/helper placement, barrel restraint, SSR/monorepo rules | `src/app/**`, `src/routes/**`, `eslint.config.*`, `tsconfig*.json` | [frontend/engineering/architecture.md](frontend/engineering/architecture.md) |
| Security | XSS/DOM sinks, URL & redirect validation, session/CSRF/OAuth boundaries, CSP/iframe/postMessage, RSC & upload hygiene | Cross-cutting (`src/**`, `index.html`, server/API boundaries) | [frontend/engineering/security.md](frontend/engineering/security.md) |
| Performance | Preventive LCP/CLS/INP defaults, media & font loading, compositor animations, bundle/third-party hygiene, anti-premature optimization | `src/routes/**`, `index.html`, `vite.config.*` | [frontend/engineering/performance.md](frontend/engineering/performance.md) |
| Testing | Layer selection, accessible locators, `userEvent`, MSW boundary mocks, per-test isolation, anti-flakiness defaults | `src/**/*.test.{ts,tsx}`, `src/test/**`, `vitest.config.ts` | [frontend/engineering/testing.md](frontend/engineering/testing.md) |
| Error Handling | Route/feature Error Boundaries, async/event failure propagation, `AbortError` handling, `{ cause }` normalization & redaction, stale-chunk recovery | `src/app/**`, `src/routes/**`, `src/shared/ui/ErrorBoundary.tsx`, `src/shared/errors/**` | [frontend/engineering/error-handling.md](frontend/engineering/error-handling.md) |
| Routing & URL State | URL as shareable state owner, typed search-param validation & serialization, `push` vs. `replace`, unrelated-param preservation, deep-link/404 parity, transition lifecycle | `src/app/router.tsx`, `src/routes/**` | [frontend/engineering/routing-and-url-state.md](frontend/engineering/routing-and-url-state.md) |
| Release & Deployment | `Cache-Control` headers, SPA/SSR rewrites, build vs. runtime public env, release SHA tags, source-map exposure, SW & asset rollouts | `index.html`, `vite.config.*`, `public/sw.js`, hosting config | [frontend/engineering/release-and-deployment.md](frontend/engineering/release-and-deployment.md) |

### Frontend design & UX (`frontend/design/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Accessibility | Semantic HTML, accessible names, keyboard/focus lifecycle, live regions, WCAG 2.2 AA defaults | `src/**/*.tsx`, `index.html` | [frontend/design/accessibility.md](frontend/design/accessibility.md) |
| UI Craft | UI consistency, visual hierarchy, typography, padding/gap/margin rhythm, surface restraint, mobile-first responsive fit, complete UI states, honest copy, anti-AI-slop | `src/**/*.tsx`, `src/index.css` | [frontend/design/ui-craft.md](frontend/design/ui-craft.md) |
| Internationalization (i18n) | BCP 47 locale & IANA time-zone pinning, `Intl.*` formatting, `<html lang>`/`dir`, externalized ICU catalogs, lazy locale loading, RTL/bidi & logical CSS, IME hygiene | `src/**/locales/**`, `src/**/i18n/**`, `index.html` | [frontend/design/i18n.md](frontend/design/i18n.md) |

### Frontend libraries (`frontend/libraries/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| React | Rendering, components, custom hooks, local UI state, suspense boundaries | `src/**/*.tsx`, `src/features/*/hooks/use*.ts`, `src/shared/hooks/use*.ts` | [frontend/libraries/react.md](frontend/libraries/react.md) |
| Tailwind CSS | Utility styling, design tokens, `p-*`/`gap-*`/`m-*` spacing, cascade layers, mobile-first & `@container` rules, focus/motion styles | `src/index.css`, `src/**/*.tsx` | [frontend/libraries/tailwind-css.md](frontend/libraries/tailwind-css.md) |
| Lucide React | UI iconography, tree-shakable icon imports, consistent sizing/stroke, accessible icon controls | `src/features/*/components/**`, `src/shared/ui/**`, `src/routes/**` | [frontend/libraries/lucide-react.md](frontend/libraries/lucide-react.md) |
| Zustand | Shared client-only UI/session state across independent consumers | `src/features/*/stores/**`, `src/shared/stores/**` | [frontend/libraries/zustand.md](frontend/libraries/zustand.md) |
| TanStack Query | Remote reads, cache keys, freshness, background sync, mutations | `src/features/*/queries/**`, `src/app/AppProviders.tsx` | [frontend/libraries/tanstack-query.md](frontend/libraries/tanstack-query.md) |
| React Hook Form | Unsaved form drafts, field state, dirty tracking, submission lifecycle | `src/**/*Form*.tsx`, `src/**/forms/**` | [frontend/libraries/react-hook-form.md](frontend/libraries/react-hook-form.md) |
| React Router | React Router v7+ modes, `createBrowserRouter`, loaders/actions, `useFetcher`, `isRouteErrorResponse`, `useBlocker` | `src/app/router.tsx`, `src/routes/**` | [frontend/libraries/react-router.md](frontend/libraries/react-router.md) |
| Base UI | Headless composite widgets (`@base-ui/react`, directly or via `shadcn/ui`), React 19 `ref` & `render` composition, dialog/portal `isolate` stacking, RHF `<Controller>`, Tailwind v4 data states | `src/shared/ui/**`, `src/features/*/components/**` | [frontend/libraries/base-ui.md](frontend/libraries/base-ui.md) |

#### Optional libraries & tooling

When a target repository uses Redux instead of Zustand + TanStack Query (or TanStack Router instead of React Router), choose **one** owner per layer rather than mixing overlapping libraries; apply Storybook only when adopting a component workshop, TanStack Table for complex data tables, TanStack Virtual only after profiling confirms a large-list DOM bottleneck, and Motion only when rich choreographed animations exceed CSS transitions:

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Redux Toolkit | Shared client-only UI/session slices, typed hooks, memoized selectors, listener middleware | `src/app/store/**`, `src/features/*/stores/**` | [frontend/libraries/redux-toolkit.md](frontend/libraries/redux-toolkit.md) |
| RTK Query | Remote reads, cache tags, invalidation, optimistic updates, Zod schema validation | `src/shared/api/**`, `src/features/*/api/**`, `src/app/store/**` | [frontend/libraries/rtk-query.md](frontend/libraries/rtk-query.md) |
| Storybook | Component workshop ESM config, typed CSF3/CSF Factories stories, per-story provider/mock isolation, `fn()` & `play` checks, `@storybook/addon-vitest` & `@storybook/addon-a11y` | `.storybook/**`, `src/**/*.stories.{ts,tsx}` | [frontend/libraries/storybook.md](frontend/libraries/storybook.md) |
| TanStack Router | File-based route generation (`routeTree.gen.ts`), `Register` typing, root context, `validateSearch` + `loaderDeps`, `ensureQueryData` handoff, `useBlocker` | `src/app/router.tsx`, `src/routes/**` | [frontend/libraries/tanstack-router.md](frontend/libraries/tanstack-router.md) |
| TanStack Table | Headless data tables (`useReactTable` v8+), stable `columns`/`EMPTY_ROWS`, React Compiler `'use no memo'`, `getRowId`, `manual*` server contracts, `aria-sort` | `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/tanstack-table.md](frontend/libraries/tanstack-table.md) |
| TanStack Virtual | Virtualized large lists, tables, and grids (`useVirtualizer`), dynamic row measurement, infinite-scroll handoff, virtualized ARIA & test sizing | `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/tanstack-virtual.md](frontend/libraries/tanstack-virtual.md) |
| Motion | `motion/react` animations, `<LazyMotion>` + `m.*` bundle discipline, `<MotionConfig reducedMotion="user">`, compositor props, keyed `<AnimatePresence>`, `useMotionValue` | `src/app/AppProviders.tsx`, `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/motion.md](frontend/libraries/motion.md) |

### Product (`product/`)

Excluded by default in `.agents/rules.json` so internal or non-monetized apps stay context-lean; remove from `exclude` when the repository implements billing/monetization or public SEO/analytics:

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Payments & Billing | Server-authoritative pricing & entitlements, PCI-scoped hosted/tokenized capture, idempotent checkout mutations, webhook-backed fulfillment, minor-unit money, ad-slot containment | `src/features/billing/**`, `src/routes/**` | [product/payments-and-billing.md](product/payments-and-billing.md) |
| SEO & Analytics | Per-route metadata & Open Graph, canonical URLs, `robots.txt`/`noindex`, `sitemap.xml`, safe `JSON-LD`, consent-gated analytics, typed PII-free tracking, ad-blocker resilience | `index.html`, `src/routes/**`, `src/shared/lib/analytics.ts`, `public/robots.txt` | [product/seo-and-analytics.md](product/seo-and-analytics.md) |

## State and data ownership

Give every piece of state **one** clear owner. Never mirror the same source of truth across two layers unless initializing an editable draft from fetched defaults.

| Value kind | Single owner |
| --- | --- |
| Ephemeral UI state for one component or subtree | Local [React](frontend/libraries/react.md) state (`useState` / `useReducer`) |
| Shareable filters, pagination, or navigation state | [Routing & URL State](frontend/engineering/routing-and-url-state.md) ([React Router](frontend/libraries/react-router.md) *or optional [TanStack Router](frontend/libraries/tanstack-router.md)*) |
| Shared client UI/session state across routes or features | [Zustand](frontend/libraries/zustand.md) store *(or optional [Redux Toolkit](frontend/libraries/redux-toolkit.md))* |
| Remote server data, caching, and mutation invalidation | [TanStack Query](frontend/libraries/tanstack-query.md) *(or optional [RTK Query](frontend/libraries/rtk-query.md))* |
| Unsaved form inputs, dirty state, and submit errors | [React Hook Form](frontend/libraries/react-hook-form.md) |
| Runtime contract validation (API, forms, URL, storage, env) | [Zod](shared/zod.md) schemas |
| HTTP transport, headers, cancellation, and HTTP-to-app error mapping | [Axios](shared/axios.md) instance *(when used, or native `fetch`)* |

## Cross-cutting app guardrails

Use the [Technology guardrails](#technology-guardrails) tables above for domain rules, and [Verify behavior](../../RULES.md#verify-behavior) and [Navigate the codebase](../../RULES.md#navigate-the-codebase) for repo-wide checks and blast-radius verification.
