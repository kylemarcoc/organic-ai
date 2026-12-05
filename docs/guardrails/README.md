# Tech Guardrails

Actionable guardrails separated by scope: `shared/`, `frontend/` (`engineering/`, `design/`, `libraries/`), and `product/` (leaving room for `backend/`). When extending an existing repo, honor its established stack, conventions, and lockfile first ([AGENTS.md](../../AGENTS.md#react-projects)).

## Technology guardrails

- **Defaults & paths:** New React SPAs default to **Vite**, **React 19**, **TypeScript**, and **Tailwind CSS v4** (add **React Router** or **TanStack Router** when multi-route; honor Next.js or other frameworks when chosen/present). Install optional libraries on demand. `Default paths` reflect [Feature-First layout](frontend/engineering/architecture.md#reference-feature-first-layout-and-dependency-flow)—preserve existing repo paths when extending an app.
- **Loading & enforcement:** [.agents/rules.json](../../.agents/rules.json) loads guardrails on demand (`trigger: model_decision` + frontmatter `description:`), and [.agents/hooks.json](../../.agents/hooks.json) enforces reading applicable active guardrails before plans or code edits (`PreToolUse`).
- **Per-repo exclusions:** Exclude unused guardrails (e.g., `axios.md`, `i18n.md` for single-locale apps while keeping `<html lang>` and `Intl.*`) in `.agents/rules.json`. By default `.agents/rules.json` excludes the 7 optional libraries (`motion.md`, `redux-toolkit.md`, `rtk-query.md`, `storybook.md`, `tanstack-router.md`, `tanstack-table.md`, `tanstack-virtual.md`) and both `product/` docs (`payments-and-billing.md`, `seo-and-analytics.md`); swap `zustand.md`+`tanstack-query.md` for Redux or `react-router.md` for `tanstack-router.md` when adopted.

### Shared (`shared/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| JavaScript | ES2015–ES2026 semantics, ESM, async/cancellation, immutability, Baseline targets | `**/*.{js,mjs,cjs}`, `package.json` | [shared/javascript.md](shared/javascript.md) |
| TypeScript | Strictness, `.ts`/`.tsx` extensions, narrowing, deprecation lint | `**/*.{ts,tsx}`, `tsconfig*.json` | [shared/typescript.md](shared/typescript.md) |
| Zod | Runtime schema validation and `z.infer` at untrusted boundaries | `src/features/*/schemas/**`, `src/shared/{config/env.ts,schemas/**}` | [shared/zod.md](shared/zod.md) |
| Axios | Shared HTTP client, timeouts, `AbortSignal`, error mapping | `src/{shared,features/*}/api/**` | [shared/axios.md](shared/axios.md) |

### Frontend engineering (`frontend/engineering/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Architecture | Feature-first DAG, file cohesion, hook/helper placement, anti-barrels, SSR/monorepos | `src/{app,routes}/**`, `eslint.config.*`, `tsconfig*.json` | [frontend/engineering/architecture.md](frontend/engineering/architecture.md) |
| Security | XSS sinks, URL/redirect validation, auth/CSRF/OAuth, CSP/postMessage, RSC/uploads | `src/**`, `index.html`, server/API boundaries | [frontend/engineering/security.md](frontend/engineering/security.md) |
| Performance | LCP/CLS/INP defaults, media/fonts, compositor motion, bundle/3P hygiene | `src/routes/**`, `index.html`, `vite.config.*` | [frontend/engineering/performance.md](frontend/engineering/performance.md) |
| Testing | Test layers, accessible locators, `userEvent`, MSW mocks, anti-flakiness | `src/**/*.test.{ts,tsx}`, `src/test/**`, `vitest.config.ts` | [frontend/engineering/testing.md](frontend/engineering/testing.md) |
| Error Handling | Error Boundaries, async failure propagation, `AbortError`, redaction, chunk recovery | `src/{app,routes}/**`, `src/shared/{ui/ErrorBoundary.tsx,errors/**}` | [frontend/engineering/error-handling.md](frontend/engineering/error-handling.md) |
| Routing & URL State | URL state ownership, typed search params, `push` vs `replace`, deep links/404 | `src/app/router.tsx`, `src/routes/**` | [frontend/engineering/routing-and-url-state.md](frontend/engineering/routing-and-url-state.md) |
| Release & Deployment | `Cache-Control`, SPA/SSR rewrites, build vs runtime env, release SHA, source maps, SW | `index.html`, `vite.config.*`, `public/sw.js` | [frontend/engineering/release-and-deployment.md](frontend/engineering/release-and-deployment.md) |

### Frontend design & UX (`frontend/design/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Accessibility | Semantic HTML, accessible names, keyboard/focus, live regions, WCAG 2.2 AA | `src/**/*.tsx`, `index.html` | [frontend/design/accessibility.md](frontend/design/accessibility.md) |
| UI Craft | Hierarchy, consistency, typography, padding/gap/margin rhythm, responsive states, honest copy | `src/**/*.tsx`, `src/index.css` | [frontend/design/ui-craft.md](frontend/design/ui-craft.md) |
| Internationalization (i18n) | BCP 47/IANA pinning, `Intl.*`, `<html lang>`/`dir`, lazy ICU catalogs, RTL/IME | `src/**/{locales,i18n}/**`, `index.html` | [frontend/design/i18n.md](frontend/design/i18n.md) |

### Frontend libraries (`frontend/libraries/`)

| Technology | Owns | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| React | Pure rendering, custom hooks, local state/effects, React 19 `ref`/actions, Suspense | `src/**/*.tsx`, `src/{features/*,shared}/hooks/use*.ts` | [frontend/libraries/react.md](frontend/libraries/react.md) |
| Tailwind CSS | v4 `@theme` tokens, cascade layers, spacing/container utilities, focus/motion styles | `src/index.css`, `src/**/*.tsx` | [frontend/libraries/tailwind-css.md](frontend/libraries/tailwind-css.md) |
| Lucide React | Tree-shakable icons, v1+ sizing/stroke defaults, accessible icon controls | `src/features/*/components/**`, `src/shared/ui/**`, `src/routes/**` | [frontend/libraries/lucide-react.md](frontend/libraries/lucide-react.md) |
| Zustand | Shared client-only UI/session stores across independent consumers | `src/{features/*,shared}/stores/**` | [frontend/libraries/zustand.md](frontend/libraries/zustand.md) |
| TanStack Query | Remote reads, key factories, caching/freshness, mutations | `src/features/*/queries/**`, `src/app/AppProviders.tsx` | [frontend/libraries/tanstack-query.md](frontend/libraries/tanstack-query.md) |
| React Hook Form | Unsaved form drafts, validation, dirty tracking, submit lifecycle | `src/**/*Form*.tsx`, `src/**/forms/**` | [frontend/libraries/react-hook-form.md](frontend/libraries/react-hook-form.md) |
| React Router | v7+ modes, `createBrowserRouter`, loaders/actions, `useFetcher`, `useBlocker` | `src/app/router.tsx`, `src/routes/**` | [frontend/libraries/react-router.md](frontend/libraries/react-router.md) |
| Base UI | `@base-ui/react` headless widgets, React 19 `ref`/`render`, portal `isolate`, RHF `<Controller>` | `src/shared/ui/**`, `src/features/*/components/**` | [frontend/libraries/base-ui.md](frontend/libraries/base-ui.md) |

#### Optional libraries & tooling

Choose **one** owner per layer per application (outside an explicit migration boundary); opt in via `.agents/rules.json` only when adopting the library (profile before TanStack Virtual; never scaffold Storybook unprompted):

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Redux Toolkit | Client UI/session slices, typed hooks, `createSelector`, listeners | `src/app/store/**`, `src/features/*/stores/**` | [frontend/libraries/redux-toolkit.md](frontend/libraries/redux-toolkit.md) |
| RTK Query | Remote reads, cache tags, invalidation, optimistic updates, Zod validation | `src/{shared,features/*}/api/**`, `src/app/store/**` | [frontend/libraries/rtk-query.md](frontend/libraries/rtk-query.md) |
| Storybook | ESM config, typed CSF3/CSF Factories, story isolation, `play` & a11y/Vitest checks | `.storybook/**`, `src/**/*.stories.{ts,tsx}` | [frontend/libraries/storybook.md](frontend/libraries/storybook.md) |
| TanStack Router | Generated route tree, `Register`, `validateSearch` + `loaderDeps`, Query handoff | `src/app/router.tsx`, `src/routes/**` | [frontend/libraries/tanstack-router.md](frontend/libraries/tanstack-router.md) |
| TanStack Table | Headless tables (`v8+`), stable `columns`/`EMPTY_ROWS`, `'use no memo'`, server `manual*` | `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/tanstack-table.md](frontend/libraries/tanstack-table.md) |
| TanStack Virtual | Profiled large-list virtualization (`v3+`), dynamic sizing, ARIA & test sizing | `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/tanstack-virtual.md](frontend/libraries/tanstack-virtual.md) |
| Motion | `motion/react` `<LazyMotion>` + `m.*`, reduced motion, compositor props, `AnimatePresence` | `src/app/AppProviders.tsx`, `src/features/*/components/**`, `src/shared/ui/**` | [frontend/libraries/motion.md](frontend/libraries/motion.md) |

### Product (`product/`)

Excluded by default in `.agents/rules.json`; opt in when shipping billing/monetization or public SEO/analytics:

| Technology | Owns (optional) | Default paths | Guardrail doc |
| --- | --- | --- | --- |
| Payments & Billing | Server-authoritative pricing/entitlements, PCI capture, idempotency, webhooks, minor-unit money | `src/features/billing/**`, `src/routes/**` | [product/payments-and-billing.md](product/payments-and-billing.md) |
| SEO & Analytics | Route metadata/OG, canonicals, `robots.txt`/`sitemap.xml`, safe JSON-LD, consent-gated analytics | `index.html`, `src/routes/**`, `src/shared/lib/analytics.ts`, `public/robots.txt` | [product/seo-and-analytics.md](product/seo-and-analytics.md) |

## State and data ownership

Give every piece of state **one** clear owner. Never mirror one source of truth across layers (except initializing an editable form draft from fetched defaults).

| Value kind | Single owner |
| --- | --- |
| Ephemeral UI state for one component/subtree | Local [React](frontend/libraries/react.md) state (`useState`/`useReducer`) |
| Shareable filters, pagination, or navigation | [Routing & URL State](frontend/engineering/routing-and-url-state.md) ([React Router](frontend/libraries/react-router.md) *or [TanStack Router](frontend/libraries/tanstack-router.md)*) |
| Shared client UI/session state across routes/features | [Zustand](frontend/libraries/zustand.md) *(or [Redux Toolkit](frontend/libraries/redux-toolkit.md))* |
| Remote server data, caching, and invalidation | [TanStack Query](frontend/libraries/tanstack-query.md) *(or [RTK Query](frontend/libraries/rtk-query.md))* |
| Unsaved form inputs, dirty state, and submit errors | [React Hook Form](frontend/libraries/react-hook-form.md) |
| Runtime validation (API, forms, URL, storage, env) | [Zod](shared/zod.md) |
| HTTP transport, cancellation, and error mapping | [Axios](shared/axios.md) *(or native `fetch`)* |

## Cross-cutting app guardrails

Use the [Technology guardrails](#technology-guardrails) tables for domain rules, plus [Verify behavior](../../RULES.md#verify-behavior) and [Navigate the codebase](../../RULES.md#navigate-the-codebase) for repo-wide checks.
