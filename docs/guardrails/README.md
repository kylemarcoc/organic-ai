# Tech Guardrails

Actionable guardrails organized into three folders so React-specific libraries are easy to distinguish from cross-cutting foundations and framework-agnostic tools: `foundations/`, `react-libraries/`, and `framework-agnostic/`. When extending an existing codebase, follow the target repository's established framework, tooling, conventions, and lockfile first ([AGENTS.md](../../AGENTS.md#react-projects)).

## Technology guardrails

### Foundations (`foundations/`)

| Technology | Owns | Guardrail doc | Primary skill |
| --- | --- | --- | --- |
| Architecture | Feature-first boundaries, one-way dependency DAG, thin routes, hook/helper placement, barrel restraint, SSR/monorepo rules | [foundations/architecture.md](foundations/architecture.md) | [Project Architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md) |
| Security | XSS/DOM sinks, URL & redirect validation, session/CSRF/OAuth boundaries, CSP/iframe/postMessage, RSC & upload hygiene | [foundations/security.md](foundations/security.md) | [React Web Security](../../.agents/skills/react-web-security/SKILL.md) |
| Performance | Preventive LCP/CLS/INP defaults, media & font loading, compositor animations, bundle/third-party hygiene, anti-premature optimization | [foundations/performance.md](foundations/performance.md) | [React Web Performance](../../.agents/skills/react-web-performance/SKILL.md) |
| Accessibility | Semantic HTML, accessible names, keyboard/focus lifecycle, live regions, WCAG 2.2 AA defaults | [foundations/accessibility.md](foundations/accessibility.md) | [React Web Accessibility](../../.agents/skills/react-web-accessibility/SKILL.md) |
| UI Craft | Visual hierarchy, typography/spacing rhythm, surface restraint, responsive fit, complete UI states, honest copy, anti-AI-slop | [foundations/ui-craft.md](foundations/ui-craft.md) | [React UI Review](../../.agents/skills/react-web-ui-review/SKILL.md) |
| Testing | Layer selection, accessible locators, `userEvent`, MSW boundary mocks, per-test isolation, anti-flakiness defaults | [foundations/testing.md](foundations/testing.md) | [React Web Testing](../../.agents/skills/react-web-testing/SKILL.md) |
| Error Handling | Route/feature Error Boundaries, async/event failure propagation, `AbortError` handling, `{ cause }` normalization & redaction, stale-chunk recovery | [foundations/error-handling.md](foundations/error-handling.md) | [React Production Debugging](../../.agents/skills/react-web-production-debugging/SKILL.md#establish-the-failing-environment) |
| Routing & URL State | URL as shareable state owner, typed search-param validation & serialization, `push` vs. `replace`, unrelated-param preservation, deep-link/404 parity, transition lifecycle | [foundations/routing-and-url-state.md](foundations/routing-and-url-state.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| Release & Deployment | `Cache-Control` headers, SPA/SSR rewrites, build vs. runtime public env, release SHA tags, source-map exposure, SW & asset rollouts | [foundations/release-and-deployment.md](foundations/release-and-deployment.md) | [Deployed release checks](../../.agents/skills/react-web-production-debugging/SKILL.md#identify-the-release) |
| Internationalization (i18n) | BCP 47 locale & IANA time-zone pinning, `Intl.*` formatting, `<html lang>`/`dir`, externalized ICU catalogs, lazy locale loading, RTL/bidi & logical CSS, IME hygiene | [foundations/i18n.md](foundations/i18n.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |

### React libraries (`react-libraries/`)

| Technology | Owns | Guardrail doc | Primary skill |
| --- | --- | --- | --- |
| React | Rendering, components, custom hooks, local UI state, suspense boundaries | [react-libraries/react.md](react-libraries/react.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| Lucide React | UI iconography, tree-shakable icon imports, consistent sizing/stroke, accessible icon controls | [react-libraries/lucide-react.md](react-libraries/lucide-react.md) | [React & Tailwind](../../.agents/skills/react-web-engineering/references/react-and-tailwind.md) |
| Zustand | Shared client-only UI/session state across independent consumers | [react-libraries/zustand.md](react-libraries/zustand.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#zustand) |
| TanStack Query | Remote reads, cache keys, freshness, background sync, mutations | [react-libraries/tanstack-query.md](react-libraries/tanstack-query.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios) |
| React Hook Form | Unsaved form drafts, field state, dirty tracking, submission lifecycle | [react-libraries/react-hook-form.md](react-libraries/react-hook-form.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#react-hook-form) |

#### Optional state & server-cache alternatives

When a target repository uses or selects Redux instead of Zustand + TanStack Query, apply these guardrails (choose **one** client store and **one** server-cache layer per app rather than mixing overlapping owners):

| Technology | Owns (optional alternative) | Guardrail doc | Primary skill |
| --- | --- | --- | --- |
| Redux Toolkit | Shared client-only UI/session slices, typed hooks, memoized selectors, listener middleware | [react-libraries/redux-toolkit.md](react-libraries/redux-toolkit.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) |
| RTK Query | Remote reads, cache tags, invalidation, optimistic updates, Zod schema validation | [react-libraries/rtk-query.md](react-libraries/rtk-query.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md) |

### Framework-agnostic tools (`framework-agnostic/`)

| Technology | Owns | Guardrail doc | Primary skill |
| --- | --- | --- | --- |
| JavaScript | Modern ECMAScript runtime semantics (ES2015–ES2026), ESM hygiene, async/cancellation, immutability, collections, target/Baseline compatibility | [framework-agnostic/javascript.md](framework-agnostic/javascript.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| TypeScript | Static types, strictness, file extensions, event/ref contracts | [framework-agnostic/typescript.md](framework-agnostic/typescript.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| Tailwind CSS | Utility styling, design tokens, layout spacing/cascade layers, responsive rules, focus/motion styles | [framework-agnostic/tailwind-css.md](framework-agnostic/tailwind-css.md) | [React & Tailwind](../../.agents/skills/react-web-engineering/references/react-and-tailwind.md) |
| Zod | Runtime validation & type inference at untrusted/external boundaries | [framework-agnostic/zod.md](framework-agnostic/zod.md) | [Project Architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations) |
| Axios | Shared HTTP client, timeouts, `AbortSignal` cancellation, error mapping | [framework-agnostic/axios.md](framework-agnostic/axios.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios) |

#### Optional tooling

When a target repository uses or adopts a component workshop, apply these guardrails (omit when unused):

| Technology | Owns (optional) | Guardrail doc | Primary skill |
| --- | --- | --- | --- |
| Storybook | Component workshop ESM config, typed CSF3/CSF Factories stories, per-story provider/mock isolation, `fn()` & `play` checks, `@storybook/addon-vitest` & `@storybook/addon-a11y` | [framework-agnostic/storybook.md](framework-agnostic/storybook.md) | [React UI Review](../../.agents/skills/react-web-ui-review/SKILL.md) |

## State and data ownership

Give every piece of state **one** clear owner. Never mirror the same source of truth across two layers unless initializing an editable draft from fetched defaults ([State, requests, and forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md)).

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

Use the [Technology guardrails](#technology-guardrails) tables above for domain rules, [Verify behavior](../../RULES.md#verify-behavior) and [Navigate the codebase](../../RULES.md#navigate-the-codebase) for repo-wide checks and blast-radius verification, and [Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md) for package resolution, `peerDependencies`/`engines` checks, and lockfile discipline.
