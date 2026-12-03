# Tech Guardrails

Actionable guardrails organized into three folders so React-specific libraries are easy to distinguish from cross-cutting foundations and framework-agnostic tools: `foundations/`, `react-libraries/`, and `framework-agnostic/`. When extending an existing codebase, follow the target repository's established framework, tooling, conventions, and lockfile first ([AGENTS.md](../../AGENTS.md#react-projects)).

## Technology guardrails

`Default paths` below reflect the default [Feature-First layout](foundations/architecture.md#reference-feature-first-layout-and-dependency-flow); when extending an existing repository or using an alternate layout (1–3 route apps, FSD, Clean/Hexagonal, or monorepos), follow the target repository's established paths first. New React SPAs default to **Vite**, **React 19**, **TypeScript**, and **Tailwind CSS v4** (adding **React Router** or **TanStack Router** when multi-route; honor Next.js or another framework when chosen or already present). Install optional stack libraries **on demand** rather than upfront. Antigravity loads each guardrail doc on demand via [.agents/rules.json](../../.agents/rules.json) (`trigger: model_decision` + `description:` in YAML frontmatter) so activation stays layout-agnostic and context-lean across IDE and subagent turns. Exclude unused guardrails (such as `axios.md`, `storybook.md`, or `i18n.md` for single-locale apps—while keeping `<html lang>` and native `Intl.*` formatting) in `.agents/rules.json` per target repo to keep rule context lean; optional foundation guardrails (`payments-and-billing.md`, `seo-and-analytics.md`) are excluded by default and opted in when needed.

### Foundations (`foundations/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Architecture | Feature-first boundaries, one-way dependency DAG, thin routes, hook/helper placement, barrel restraint, SSR/monorepo rules | `src/app/**`, `src/routes/**`, `eslint.config.*`, `tsconfig*.json` | [foundations/architecture.md](foundations/architecture.md) |
| Security | XSS/DOM sinks, URL & redirect validation, session/CSRF/OAuth boundaries, CSP/iframe/postMessage, RSC & upload hygiene | Cross-cutting (`src/**`, `index.html`, server/API boundaries) | [foundations/security.md](foundations/security.md) |
| Performance | Preventive LCP/CLS/INP defaults, media & font loading, compositor animations, bundle/third-party hygiene, anti-premature optimization | `src/routes/**`, `index.html`, `vite.config.*` | [foundations/performance.md](foundations/performance.md) |
| Accessibility | Semantic HTML, accessible names, keyboard/focus lifecycle, live regions, WCAG 2.2 AA defaults | `src/**/*.tsx`, `index.html` | [foundations/accessibility.md](foundations/accessibility.md) |
| UI Craft | UI consistency, visual hierarchy, typography, padding/gap/margin rhythm, surface restraint, mobile-first responsive fit, complete UI states, honest copy, anti-AI-slop | `src/**/*.tsx`, `src/index.css` | [foundations/ui-craft.md](foundations/ui-craft.md) |
| Testing | Layer selection, accessible locators, `userEvent`, MSW boundary mocks, per-test isolation, anti-flakiness defaults | `src/**/*.test.{ts,tsx}`, `src/test/**`, `vitest.config.ts` | [foundations/testing.md](foundations/testing.md) |
| Error Handling | Route/feature Error Boundaries, async/event failure propagation, `AbortError` handling, `{ cause }` normalization & redaction, stale-chunk recovery | `src/app/**`, `src/routes/**`, `src/shared/ui/ErrorBoundary.tsx`, `src/shared/errors/**` | [foundations/error-handling.md](foundations/error-handling.md) |
| Routing & URL State | URL as shareable state owner, typed search-param validation & serialization, `push` vs. `replace`, unrelated-param preservation, deep-link/404 parity, transition lifecycle | `src/app/router.tsx`, `src/routes/**` | [foundations/routing-and-url-state.md](foundations/routing-and-url-state.md) |
| Release & Deployment | `Cache-Control` headers, SPA/SSR rewrites, build vs. runtime public env, release SHA tags, source-map exposure, SW & asset rollouts | `index.html`, `vite.config.*`, `public/sw.js`, hosting config | [foundations/release-and-deployment.md](foundations/release-and-deployment.md) |
| Internationalization (i18n) | BCP 47 locale & IANA time-zone pinning, `Intl.*` formatting, `<html lang>`/`dir`, externalized ICU catalogs, lazy locale loading, RTL/bidi & logical CSS, IME hygiene | `src/**/locales/**`, `src/**/i18n/**`, `index.html` | [foundations/i18n.md](foundations/i18n.md) |

#### Optional foundation guardrails

Excluded by default in `.agents/rules.json` so internal or non-monetized apps stay context-lean; remove from `exclude` when the repository implements billing/monetization or public SEO/analytics:

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Payments & Billing | Server-authoritative pricing & entitlements, PCI-scoped hosted/tokenized capture, idempotent checkout mutations, webhook-backed fulfillment, minor-unit money, ad-slot containment | `src/features/billing/**`, `src/routes/**` | [foundations/payments-and-billing.md](foundations/payments-and-billing.md) |
| SEO & Analytics | Per-route metadata & Open Graph, canonical URLs, `robots.txt`/`noindex`, `sitemap.xml`, safe `JSON-LD`, consent-gated analytics, typed PII-free tracking, ad-blocker resilience | `index.html`, `src/routes/**`, `src/shared/lib/analytics.ts`, `public/robots.txt` | [foundations/seo-and-analytics.md](foundations/seo-and-analytics.md) |

### React libraries (`react-libraries/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| React | Rendering, components, custom hooks, local UI state, suspense boundaries | `src/**/*.tsx`, `src/features/*/hooks/use*.ts`, `src/shared/hooks/use*.ts` | [react-libraries/react.md](react-libraries/react.md) |
| Lucide React | UI iconography, tree-shakable icon imports, consistent sizing/stroke, accessible icon controls | `src/features/*/components/**`, `src/shared/ui/**`, `src/routes/**` | [react-libraries/lucide-react.md](react-libraries/lucide-react.md) |
| Zustand | Shared client-only UI/session state across independent consumers | `src/features/*/stores/**`, `src/shared/stores/**` | [react-libraries/zustand.md](react-libraries/zustand.md) |
| TanStack Query | Remote reads, cache keys, freshness, background sync, mutations | `src/features/*/queries/**`, `src/app/AppProviders.tsx` | [react-libraries/tanstack-query.md](react-libraries/tanstack-query.md) |
| React Hook Form | Unsaved form drafts, field state, dirty tracking, submission lifecycle | `src/**/*Form*.tsx`, `src/**/forms/**` | [react-libraries/react-hook-form.md](react-libraries/react-hook-form.md) |

#### Optional state & server-cache alternatives

When a target repository uses or selects Redux instead of Zustand + TanStack Query, apply these guardrails (choose **one** client store and **one** server-cache layer per app rather than mixing overlapping owners):

| Technology | Owns (optional alternative) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Redux Toolkit | Shared client-only UI/session slices, typed hooks, memoized selectors, listener middleware | `src/app/store/**`, `src/features/*/stores/**` | [react-libraries/redux-toolkit.md](react-libraries/redux-toolkit.md) |
| RTK Query | Remote reads, cache tags, invalidation, optimistic updates, Zod schema validation | `src/shared/api/**`, `src/features/*/api/**`, `src/app/store/**` | [react-libraries/rtk-query.md](react-libraries/rtk-query.md) |

### Framework-agnostic tools (`framework-agnostic/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| JavaScript | Modern ECMAScript runtime semantics (ES2015–ES2026), ESM hygiene, async/cancellation, immutability, collections, target/Baseline compatibility | `**/*.{js,mjs,cjs}`, `package.json` | [framework-agnostic/javascript.md](framework-agnostic/javascript.md) |
| TypeScript | Static types, strictness, file extensions, event/ref contracts | `**/*.{ts,tsx}`, `tsconfig*.json` | [framework-agnostic/typescript.md](framework-agnostic/typescript.md) |
| Tailwind CSS | Utility styling, design tokens, `p-*`/`gap-*`/`m-*` spacing, cascade layers, mobile-first & `@container` rules, focus/motion styles | `src/index.css`, `src/**/*.tsx` | [framework-agnostic/tailwind-css.md](framework-agnostic/tailwind-css.md) |
| Zod | Runtime validation & type inference at untrusted/external boundaries | `src/features/*/schemas/**`, `src/shared/config/env.ts`, `src/shared/schemas/**` | [framework-agnostic/zod.md](framework-agnostic/zod.md) |
| Axios | Shared HTTP client, timeouts, `AbortSignal` cancellation, error mapping | `src/shared/api/**`, `src/features/*/api/**` | [framework-agnostic/axios.md](framework-agnostic/axios.md) |

#### Optional tooling

When a target repository uses or adopts a component workshop, apply these guardrails (omit when unused):

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Storybook | Component workshop ESM config, typed CSF3/CSF Factories stories, per-story provider/mock isolation, `fn()` & `play` checks, `@storybook/addon-vitest` & `@storybook/addon-a11y` | `.storybook/**`, `src/**/*.stories.{ts,tsx}` | [framework-agnostic/storybook.md](framework-agnostic/storybook.md) |

## State and data ownership

Give every piece of state **one** clear owner. Never mirror the same source of truth across two layers unless initializing an editable draft from fetched defaults.

| Value kind | Single owner |
| --- | --- |
| Ephemeral UI state for one component or subtree | Local [React](react-libraries/react.md) state (`useState` / `useReducer`) |
| Shareable filters, pagination, or navigation state | [Routing & URL State](foundations/routing-and-url-state.md) (router & URL search params) |
| Shared client UI/session state across routes or features | [Zustand](react-libraries/zustand.md) store *(or optional [Redux Toolkit](react-libraries/redux-toolkit.md))* |
| Remote server data, caching, and mutation invalidation | [TanStack Query](react-libraries/tanstack-query.md) *(or optional [RTK Query](react-libraries/rtk-query.md))* |
| Unsaved form inputs, dirty state, and submit errors | [React Hook Form](react-libraries/react-hook-form.md) |
| Runtime contract validation (API, forms, URL, storage, env) | [Zod](framework-agnostic/zod.md) schemas |
| HTTP transport, headers, cancellation, and HTTP-to-app error mapping | [Axios](framework-agnostic/axios.md) instance *(when used, or native `fetch`)* |

## Cross-cutting app guardrails

Use the [Technology guardrails](#technology-guardrails) tables above for domain rules, and [Verify behavior](../../RULES.md#verify-behavior) and [Navigate the codebase](../../RULES.md#navigate-the-codebase) for repo-wide checks and blast-radius verification.
