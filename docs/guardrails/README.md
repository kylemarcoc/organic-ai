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
| Error Handling | Route/feature Error Boundaries, async/event failure propagation, `AbortError` handling, `{ cause }` normalization & redaction, stale-chunk recovery | [foundations/error-handling.md](foundations/error-handling.md) | [React Production Debugging](../../.agents/skills/react-web-production-debugging/SKILL.md) |
| Routing & URL State | URL as shareable state owner, typed search-param validation & serialization, `push` vs. `replace`, unrelated-param preservation, deep-link/404 parity, transition lifecycle | [foundations/routing-and-url-state.md](foundations/routing-and-url-state.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| Release & Deployment | `Cache-Control` headers, SPA/SSR rewrites, build vs. runtime public env, release SHA tags, source-map exposure, SW & asset rollouts | [foundations/release-and-deployment.md](foundations/release-and-deployment.md) | [React Release Verification](../../.agents/skills/react-web-release-verification/SKILL.md) |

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
| TypeScript | Static types, strictness, file extensions, event/ref contracts | [framework-agnostic/typescript.md](framework-agnostic/typescript.md) | [React Web Engineering](../../.agents/skills/react-web-engineering/SKILL.md) |
| Tailwind CSS | Utility styling, design tokens, responsive rules, focus/motion styles | [framework-agnostic/tailwind-css.md](framework-agnostic/tailwind-css.md) | [React & Tailwind](../../.agents/skills/react-web-engineering/references/react-and-tailwind.md) |
| Zod | Runtime validation & type inference at untrusted/external boundaries | [framework-agnostic/zod.md](framework-agnostic/zod.md) | [Project Architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations) |
| Axios | Shared HTTP client, timeouts, `AbortSignal` cancellation, error mapping | [framework-agnostic/axios.md](framework-agnostic/axios.md) | [State, Requests & Forms](../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios) |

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

### Architecture and naming

- **Enforce unidirectional feature-first boundaries (`app` / `routes` → `features` → `shared`).** Keep routes thin, isolate vertical business capabilities inside `features/<feature>/` (`components/`, `api/`, `queries/`, `schemas/`, `hooks/`), keep `shared/` strictly domain-agnostic (Rule of Three), compose cross-feature workflows upward in `routes/`, avoid `shared/` `index.ts` mega-barrels, and enforce import boundaries in ESLint ([foundations/architecture.md](foundations/architecture.md), [Project architecture](../../.agents/skills/react-web-engineering/references/project-architecture.md#standard-folder-locations)).
- **Follow consistent naming:** `kebab-case` for route and feature directories, `PascalCase` for component files (`ProfileForm.tsx`), `use*` for custom hooks (`useOnlineStatus.ts`), `.tsx` only when JSX is present and `.ts` otherwise, `on*` for callback props, `handle*` for local handlers, and colocated tests matching their subject (`ProfileForm.test.tsx`).
- **Verify cross-module blast radius** via `tsc --noEmit` and explicit import tracing rather than assuming text search caught every barrel or alias consumer ([Navigate the codebase](../../RULES.md#navigate-the-codebase)).

### Dependencies, modern imports, and lockfiles

- **Never leave unpinned floating ranges without a committed lockfile.** Resolve latest compatible stable releases during scaffolding or authorized upgrades and keep the existing lockfile authoritative during routine changes ([Dependency versions](../../.agents/skills/react-web-engineering/references/dependency-versions.md)).
- **Verify `peerDependencies`, `engines`, and release notes** before accepting npm `latest` tags, and keep `react`, `react-dom`, `@types/react`, and `@types/react-dom` aligned.
- **Avoid deprecated imports and APIs:** inspect installed `.d.ts` / type definitions for `@deprecated` when adding or copying imports, prefer supported replacements for the installed major version, and isolate unavoidable exceptions (such as a React class `Component` Error Boundary) in one shared wrapper.
- **Enforce deprecation lint rules:** enable type-aware `@typescript-eslint/no-deprecated` and `no-restricted-imports` in ESLint for new/modernized React apps, and **never disable** those rules via `eslint-disable` comments or config overrides.

### Accessibility and UI restraint

- **Start with semantic native HTML:** `<button type="button">` for non-submit actions (`type="submit"` inside forms), `<a href>` for navigation, `<label>` associated with every control, and accessible names on icon-only controls ([foundations/accessibility.md](foundations/accessibility.md), [React Web Accessibility](../../.agents/skills/react-web-accessibility/SKILL.md)).
- **Target WCAG 2.2 Level AA** by default when no stricter project target is specified: verify logical keyboard Tab order, visible `focus-visible:` outlines on interactive controls, modal focus trapping and return-on-close, `aria-invalid`/`aria-describedby` form errors, and `prefers-reduced-motion` (`motion-reduce:`) support ([foundations/accessibility.md](foundations/accessibility.md)).
- **Preserve intentional visual creativity (never impose blanket styling bans):** when extending an existing app, reuse its design tokens, palette, and typography; on greenfield or brand screens, establish a coherent visual direction with a clear typographic scale, deliberate palette, focal hierarchy, and purposeful motion (`motion-reduce:`). Do **not** impose blanket bans on gradients, blur, shadows, or custom brand colors when they reinforce hierarchy and legibility ([foundations/ui-craft.md](foundations/ui-craft.md)).
- **Prevent structural, functional, and copy AI-slop:** omit unrequested KPI summary strips, fake sparklines/charts, card-in-card nesting clutter, and decorative placeholder widgets on functional screens; never ship dead/no-op controls (`onClick={() => {}}`, `href="#"`, or non-working filter inputs); keep at most one clear primary CTA emphasis per section or form; apply `tabular-nums` to aligned numeric metrics and tables; prevent mobile horizontal overflow (`flex-wrap`, `min-w-0`); and write realistic domain copy without `Lorem ipsum`, `John Doe`, `Acme Corp`, marketing hype (`"Supercharge your workflow"`, `"Seamless"`), or gratuitous UI emojis unless domain-requested ([foundations/ui-craft.md](foundations/ui-craft.md), [React UI Review](../../.agents/skills/react-web-ui-review/SKILL.md), [Maintain quality](../../RULES.md#maintain-quality)).

### Security, storage, and environment boundaries

- **Prefer React text rendering.** Never inject raw HTML (`dangerouslySetInnerHTML`) or render untrusted Markdown without a verified sanitizer covering the final render sink ([foundations/security.md](foundations/security.md), [React Web Security](../../.agents/skills/react-web-security/SKILL.md)).
- **Validate navigation and redirects:** require `http:` / `https:` protocols (plus `rel="noopener noreferrer"` for untrusted external links) and restrict internal redirects or OAuth callbacks to an explicit allowed-origin list—always reject `javascript:` and `data:` URLs.
- **Protect credentials, env config, and browser storage:** validate public client env vars (`import.meta.env` / `VITE_*`) once at startup with [Zod](framework-agnostic/zod.md) so missing public config fails fast, never expose server secrets in client bundles or public env prefixes, parse `localStorage`/`sessionStorage` via Zod `safeParse` with `DOMException` handling, enforce CSRF protections on cookie-authenticated writes, and reset client stores and query caches on logout or account switch.

### No silent failures and honest UI states

- **Forbid empty `catch {}` blocks and silent fallback masking** (such as `?? []` or mock defaults hiding API or Zod parse failures); only explicit request cancellations (`axios.isCancel` / `AbortError`) may exit quietly without surfacing an error ([foundations/error-handling.md](foundations/error-handling.md)).
- **Render explicit pending, empty, error, and recovery/retry states** for async workflows so users never mistake a failed load for empty data.
- **Sanitize surfaced errors:** never expose raw stack traces, internal service URLs, tokens, cookies, or PII in UI error alerts or public telemetry (preserving the underlying error via `{ cause }` for internal diagnostics) ([foundations/error-handling.md](foundations/error-handling.md), [React Production Debugging](../../.agents/skills/react-web-production-debugging/SKILL.md)).

### Testing, performance, bundle, and release readiness

- **Test at the narrowest reliable layer first:** unit tests for pure schemas/helpers, component/integration tests for loading/empty/error/recovery states, **Playwright** with role/label locators and isolated worker state for critical user journeys, and **axe** for accessibility scans; use **Grafana k6** when load/concurrency risk requires stress testing ([foundations/testing.md](foundations/testing.md), [React Web Testing](../../.agents/skills/react-web-testing/SKILL.md)).
- **Protect bundle size and layout stability (CLS `<= 0.1`):** code-split heavy routes, charts, editors, and large modals via `React.lazy` + `<Suspense>` (inside feature/route Error Boundaries that handle stale chunk errors without infinite reload loops), keep imports tree-shakeable (avoid giant barrel imports), inspect `vite build` output when adding dependencies, give media/skeletons explicit dimensions or `aspect-ratio`, and virtualize large lists only when profiling justifies it while preserving keyboard navigation ([foundations/performance.md](foundations/performance.md)).
- **Measure before optimizing:** establish a reproducible baseline in production builds with Chrome DevTools, React DevTools / `<Profiler>`, Lighthouse, or `web-vitals` (targeting 75th-percentile LCP `<= 2.5 s`, INP `<= 200 ms`, CLS `<= 0.1`) before adding caching or memoization ([foundations/performance.md](foundations/performance.md), [React Web Performance](../../.agents/skills/react-web-performance/SKILL.md), [Web Vitals and profiling](../../.agents/skills/react-web-performance/references/measurement.md)).
- **Verify real deployment paths:** separate `no-cache` entry HTML/`sw.js` from `immutable` hashed assets, confirm SPA rewrites and true `404` static/API boundaries, stamp deployed builds, and verify source-map and service-worker transitions ([foundations/release-and-deployment.md](foundations/release-and-deployment.md), [foundations/routing-and-url-state.md](foundations/routing-and-url-state.md), [React Release Verification](../../.agents/skills/react-web-release-verification/SKILL.md)).
