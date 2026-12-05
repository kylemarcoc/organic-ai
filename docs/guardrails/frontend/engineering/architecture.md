---
trigger: model_decision
description: "React architecture guardrails: apply when planning, creating, splitting, or moving files, routes, features, shared modules, hooks, helpers, per-file content boundaries, barrels, path aliases, circular dependencies, SSR/RSC boundaries, or ESLint/TS import rules."
---

# React Architecture Guardrails

## Scope and ownership

Architecture owns directory topology, module and feature boundaries, per-file cohesion and module content anatomy, one-way dependency direction, route composition versus domain vertical slices versus domain-agnostic shared code, barrel and path-alias discipline, client/server split, and graduation rules as an application scales. When extending an existing codebase, preserve its established folder layout, framework routing conventions, and workspace boundaries first ([AGENTS.md](../../../../AGENTS.md#react-projects)).

Non-overlapping rules live in sibling docs: [Routing & URL State](routing-and-url-state.md) owns search-param parsing, history semantics, and route transition lifecycle; [Error Handling](error-handling.md) owns boundary recovery and stale-chunk reloads; [Performance](performance.md) owns lazy route splitting and fetch-waterfall prevention; [Security](security.md) owns Server Action authz, DTO sanitization, and trust boundaries; [JavaScript](../../shared/javascript.md) owns ESM runtime hygiene, target/Baseline compatibility, and baseline JS lint rules; [TypeScript](../../shared/typescript.md) owns compiler strictness and `.ts`/`.tsx` extensions; and [Zod](../../shared/zod.md), [Axios](../../shared/axios.md), [TanStack Query](../libraries/tanstack-query.md), [Zustand](../libraries/zustand.md), [Redux Toolkit](../libraries/redux-toolkit.md), and [RTK Query](../libraries/rtk-query.md) own boundary libraries.

## Guardrails

### Do

- **Default multi-workflow React apps to Unidirectional Feature-First Vertical Slices (`app` / `routes` → `features` → `shared`):**
  - `src/app/` owns root providers (`QueryClientProvider`, store provider, top-level fallback boundary), router wiring, startup public env validation ([Zod](../../shared/zod.md)), and cross-feature logout/session-switch cleanup orchestration ([Security](security.md)).
  - `src/routes/` (or the framework's route directory) owns thin route entry shells: URL param and search-param parsing, `React.lazy` + `<Suspense>` + route `<ErrorBoundary resetKeys>`, page titles/landmarks, and composing one or more features.
  - `src/features/<feature>/` owns self-contained business capabilities (`components/`, `api/`, `queries/`, `schemas/`, `hooks/`, `stores/` as needed, with colocated `*.test.ts(x)`). Deleting `features/<feature>/` must remove that capability cleanly without leaving orphaned domain logic in global folders.
  - `src/shared/` owns strictly domain-agnostic primitives and infrastructure (`shared/ui/`, `shared/api/`, `shared/config/`, `shared/errors/`, `shared/lib/`, `shared/hooks/`, `shared/types/`). Promote code into `shared/` only after **Rule of Three** evidence proves genuine, domain-free reuse across independent features.
- **Enforce a strict one-way dependency DAG (`app` / `routes` → `features` → `shared`) and break circular imports structurally.** Eliminate all runtime value cycles—including intra-feature and intra-`shared/` loops (`a.ts` ↔ `b.ts`) and indirect barrel cycles. When two modules need each other, extract the shared contract, types, or pure helpers into a third leaf module that both import, or invert control via callbacks/parameters; use `import type` (with `verbatimModuleSyntax`, [TypeScript](../../shared/typescript.md)) when only type references are shared so erased type imports do not create runtime TDZ hazards.
- **Keep sibling features decoupled and compose upward in `routes/`.** A feature slice must not reach into another feature's internal folders (`features/billing` ↛ `features/inventory/*`). Coordinate sibling features in the owning route via props, render slots/`children`, or URL search params ([Routing & URL State](routing-and-url-state.md), [State and data ownership](../../README.md#state-and-data-ownership)). When 3+ features genuinely share a core read model (such as authenticated `SessionUser`), expose a minimal read-only contract module—or graduate to an `entities/` layer in Feature-Sliced Design.
- **Keep routes and UI components free of raw transport and unvalidated boundary logic.** Place HTTP calls in `api/` ([Axios](../../shared/axios.md) when used, or native fetch), cache keys/options in `queries/` ([TanStack Query](../libraries/tanstack-query.md) or optional [RTK Query](../libraries/rtk-query.md)), and runtime schemas in `schemas/` ([Zod](../../shared/zod.md)). Scope React Context providers to the narrowest subtree that needs them rather than stacking feature state providers in `app/`.
- **Keep `hooks/` scoped to stateful or effectful React composition—never pure helpers or disguised stores.** Place feature-specific `use*` hooks in `features/<feature>/hooks/` (colocated with `use*.test.ts`) and promote strictly domain-agnostic hooks (`useOnlineStatus.ts`, `useMediaQuery.ts`) to `shared/hooks/` per the `shared/` promotion criteria above. Keep pure functions that call zero React hooks in `lib/` (`formatCurrency.ts`, never `useFormatCurrency.ts`), server-cache hooks/options in `queries/` ([TanStack Query](../libraries/tanstack-query.md) or optional [RTK Query](../libraries/rtk-query.md)), shared cross-feature client state in `stores/` ([Zustand](../libraries/zustand.md) or optional [Redux Toolkit](../libraries/redux-toolkit.md)), and JSX rendering in `components/*.tsx` ([React](../libraries/react.md), [TypeScript](../../shared/typescript.md)).
- **Follow consistent naming:** `kebab-case` for route and feature directories, `PascalCase` for component files (`ProfileForm.tsx`), `use*` for custom hooks (`useOnlineStatus.ts`), `.tsx` only when JSX is present ([TypeScript](../../shared/typescript.md)), `on*` for callback props, `handle*` for local handlers, and colocated tests matching their subject (`ProfileForm.test.tsx`).
- **Keep each file cohesive around one architectural role and Fast Refresh–safe exports:** Default to one primary exported component or `use*` hook per file matching its folder role and filename (`InvoicePanel.tsx` → `InvoicePanel`, `useInvoiceSelection.ts` → `useInvoiceSelection`), allowing multiple primary exports only for tightly coupled compound component families sharing an internal contract/context (e.g., `Dialog`, `DialogTrigger`, `DialogContent`) or companion hooks sharing one private subscription/context (see [Per-file content boundaries by role](#per-file-content-boundaries-by-role)). In `.tsx` component files, export only React components and erased TypeScript `type`/`interface` declarations—move non-component runtime exports (`Context` + `use*` consumer hooks, `cva()` variant builders, schemas, query options, stores, runtime constants, and pure helpers) to their owning `.ts` modules so Vite Fast Refresh (`eslint-plugin-react-refresh`) stays intact. Split a file on behavioral boundaries—when a private helper or presentational subcomponent gains a second consumer, non-trivial local state/effects/queries, an independent test/story need, or a distinct domain responsibility—rather than arbitrary line counts; keep small, single-consumer private helpers and tiny presentational subcomponents colocated in the same file.
- **Follow a predictable top-down intra-file anatomy** (honoring existing repository lint/formatter conventions first): order module contents consistently as (1) line-1 framework directives (`'use client'`, `'use server'`) when used, followed by grouped imports (guard/side-effect imports such as `import 'server-only'` or CSS → external packages → cross-layer `@/*` → local relative `./*` / `../*`, using `import type` per [TypeScript](../../shared/typescript.md)), (2) module-level types and pure hoisted static constants (no mutable module-level singletons, [JavaScript](../../shared/javascript.md)), (3) the primary exported symbol matching the filename (preferring named exports per [JavaScript](../../shared/javascript.md#do)), and (4) narrow, non-exported file-local helpers (preferring hoisted `function` declarations) or tiny presentational sub-parts at the bottom. Inside React components, keep a structural top-down flow: hooks and derived render values at the top (before any early returns per [React](../libraries/react.md)), followed by handlers/effects, early-return guard clauses, and the main JSX `return`.
- **Practice strict anti-barrel and path-alias discipline.** Configure one clear root alias (`@/*` → `./src/*` aligned across `tsconfig.json`, your bundler, and `vitest.config.ts`) for cross-layer imports while using short relative imports (`./*`, `../*`) inside the same feature slice—or preserve relative cross-layer paths when extending a project without `tsconfig.json` `paths` aliases. Avoid `index.ts` mega-barrels in `shared/` or internal feature subfolders (`shared/index.ts`, `shared/ui/index.ts`, `components/index.ts`), which bloat Vite cold starts, slow Vitest module transforms, hurt tree-shaking, and cause circular temporal-dead-zone (`ReferenceError`) failures. Import shared modules directly (`@/shared/ui/StatusBadge`); if a feature exposes `features/<feature>/index.ts`, export only route-facing entry symbols and never import that `index.ts` from inside the same feature.
- **Guard Server / Client boundaries in SSR and RSC frameworks.** When using React Server Components, SSR, or framework server functions, guard server-only modules (DB clients, private credentials, internal SDKs) with `import 'server-only'`, push `'use client'` directives down to interactive leaf components rather than wrapping full route layouts, pass only serializable props across Server → Client boundaries, and isolate client stores ([Zustand](../libraries/zustand.md) or optional [Redux Toolkit](../libraries/redux-toolkit.md)) and `QueryClient` instances per request.
- **Right-size architecture and enforce graduation rules when scale changes:**
  - *Small single-workflow apps (1–3 routes):* Colocate directly under `src/routes/<route>/` (`components/`, `api/`, `schemas/`) without empty `features/` scaffolding until independent workflows emerge.
  - *Feature-Sliced Design (FSD)* (large multi-squad frontends): Enforce strict top-down layer imports (`app` → `pages` → `widgets` → `features` → `entities` → `shared`), forbid cross-slice imports on the same layer, and expose slices strictly via public APIs.
  - *Clean / Hexagonal* (complex domain rules tested outside React): Keep `domain/` and `application/` pure TypeScript with zero `react`, `axios`, or router imports; point `adapters/react/` and `adapters/http/` inward toward `application/ports/`.
  - *Workspace Monorepos (`apps/*`, `packages/*`):* Consume shared workspace packages strictly through `package.json` `exports` subpaths (`@org/ui/button`)—never via relative paths into `../../packages/*/src/*`—and disallow `packages/*` from importing `apps/*`.
- **Enforce architectural boundaries and acyclic imports mechanically.** Use `defineConfig` from `'eslint/config'` (`ESLint >= 9.22.0`; not `@deprecated` `tseslint.config()`) with composed layer- and role-scoped `no-restricted-imports` patterns for zero-plugin layer, role-content, and `@/features/*/*` isolation (and adopt `eslint-plugin-boundaries` when you also need element-aware enforcement across relative sibling-slice imports). Because zone rules alone cannot catch intra-feature or intra-`shared/` cycles, pair them with either `eslint-plugin-import-x` (`import-x/no-cycle` with `ignoreExternal: true` and `eslint-import-resolver-typescript`) in ESLint or a fast graph check in CI (`dpdm --no-warning --no-tree --exit-code circular:1 -T <entry>` or `dependency-cruiser`), plus `tsc --noEmit` to verify full cross-module blast radius ([TypeScript](../../shared/typescript.md), [Navigate the codebase](../../../../RULES.md#navigate-the-codebase)).

### Don't

- **Never organize medium-to-large apps into flat technical-role buckets** (`src/components/`, `src/containers/`, `src/hooks/`, `src/services/`, `src/utils/` mixing unrelated business domains) unless matching a small existing repository's established convention.
- **Never import upward against the dependency DAG** (`shared/` importing `features/`, `routes/`, or `app/`, or `features/` importing `routes/` or `app/`) **or introduce runtime circular imports** (including intra-feature/intra-`shared/` cycles or lazy `require()`/dynamic-import workarounds to mask TDZ errors).
- **Never reach deep into another feature's internals** (`@/features/invoices/internal/invoiceStore` or `../../invoices/components/InternalRow`).
- **Never create `shared/index.ts` or `shared/ui/index.ts` mega-barrels**, and never import a feature's own `index.ts` barrel from within that feature.
- **Never leak domain-specific business logic or entity types** (`Invoice`, `Checkout`, `WorkspaceAccount`) into `shared/lib/` or `shared/ui/`—keep `shared/` reusable across any product domain.
- **Never disguise pure utilities, raw data-fetching wrappers, or domain state inside `hooks/` or `shared/hooks/`**—follow [React](../libraries/react.md#dont) hook naming rules, avoid bespoke `useEffect` + `fetch` hooks where `queries/` owns server state, and never place feature-coupled hooks (`useInvoiceFilters`) in `shared/hooks/`.
- **Never embed raw `axios`/`fetch` transport calls, unvalidated `JSON.parse()` casts, or silent `catch {}` blocks directly inside route entry files** ([React](../libraries/react.md); [Axios](../../shared/axios.md) when used).
- **Never build kitchen-sink files that mix architectural roles, export multiple unrelated components from one `.tsx` file, or export non-component runtime values** (hooks, contexts, `cva()` builders, schemas, stores) alongside React components (which breaks Vite Fast Refresh).
- **Never split files purely on arbitrary line-count thresholds or over-fragment single-consumer private helpers** into a swarm of tiny one-off modules.
- **Never stack feature-specific mutable state Context providers at `src/app/` ("Provider Hell")** or duplicate URL/server state across React Context, client stores, and query caches.
- **Never disable architectural `no-restricted-imports`, `boundaries/*`, or cycle-detection lint rules** via `eslint-disable` comments or config overrides.

## Minimal patterns

### Reference Feature-First layout and dependency flow

```text
# Dependency flow (one-way DAG): app/ -> routes/ -> features/<slice>/ -> shared/
src/
├── app/                              # Root providers, router, startup env check
│   ├── AppProviders.tsx
│   └── router.tsx
├── routes/                           # Thin route shells (URL state + feature composition)
│   └── BillingWorkspaceRoute.tsx     # Composes account-switcher + invoices
├── features/                         # Self-contained vertical business slices
│   ├── account-switcher/
│   │   └── components/AccountSwitcher.tsx
│   └── invoices/
│       ├── api/invoicesApi.ts           # Axios/fetch + Zod boundary parsing
│       ├── components/
│       │   ├── InvoicePanel.tsx
│       │   └── InvoicePanel.test.tsx    # Colocated feature integration test
│       ├── hooks/useInvoiceSelection.ts # Feature-scoped stateful React hook (.ts)
│       ├── queries/invoiceQueries.ts    # Query key factory + queryOptions
│       ├── schemas/invoiceSchema.ts     # Zod contracts + z.infer types
│       └── stores/invoiceDrawerStore.ts # Feature-scoped client-only UI store
└── shared/                           # Domain-agnostic primitives (Rule of Three)
    ├── api/httpClient.ts
    ├── config/env.ts
    ├── errors/appError.ts            # Sanitized boundary AppError contract
    ├── hooks/useOnlineStatus.ts      # Domain-agnostic React hook (Rule of Three)
    ├── lib/formatCurrency.ts         # Pure generic helper (zero React/domain imports)
    ├── types/pagination.ts           # Erased compile-time types only (no runtime values)
    └── ui/
        ├── ErrorBoundary.tsx
        └── StatusBadge.tsx           # Direct import (@/shared/ui/StatusBadge, no mega-barrel)
```

### Per-file content boundaries by role

| File role | Primary exports | Allowed private internals | Must not contain |
| --- | --- | --- | --- |
| `app/*.ts(x)` | Root providers (`AppProviders`), router wiring, startup env/session-cleanup orchestration | Composition helpers, top-level fallback UI | Feature business logic, stacked feature-specific mutable Context providers |
| `routes/*Route.tsx` | Single route shell component matching filename (plus framework `loader`/`action`/`error` exports when required) | Narrow layout glue, `React.lazy` declarations | Raw `axios`/`fetch`, domain business logic, inline Zod schemas |
| `components/*.tsx` | One primary React component matching filename (or one tightly coupled compound family) + erased `type`/`interface` props | Small single-consumer presentational subcomponents, pure UI formatting/mapping helpers, hoisted static constants | Multiple unrelated exported components, `Context` + `use*` hook + `*Provider` mixed exports, exported hooks/stores/schemas/runtime constants (breaks Fast Refresh), raw transport calls |
| `shared/ui/*.tsx` | One domain-agnostic UI primitive (or compound family) + erased prop types | Private styling/variant helpers, small internal sub-parts | Domain entities/business logic, feature imports, exported non-component runtime values (move shared `cva()` builders to sibling `.ts`) |
| `hooks/use*.ts` | One primary `use*` custom hook matching filename (or tightly paired hooks sharing one private subscription/context) + return/option types ([React](../libraries/react.md)) | Private subscribe/helper functions scoped to the hook | JSX (`.tsx`), hook-free pure utilities, bespoke `useEffect` + `fetch` server caches |
| `api/*Api.ts` | Typed transport functions accepting `signal?: AbortSignal` ([Axios](../../shared/axios.md) or `fetch`) | Request/response mappers, boundary error mapping | React imports/hooks, component state, query cache configuration |
| `queries/*Queries.ts` | Query key factory, `queryOptions(...)`, mutation hooks ([TanStack Query](../libraries/tanstack-query.md)) | Narrow cache-update helpers | Raw JSX, unvalidated `axios`/`fetch` transport setup |
| `schemas/*Schema.ts` | Zod schemas, `z.infer` types, pure `parse*` helpers ([Zod](../../shared/zod.md)) | Private sub-schemas, refinement predicates | React hooks, stores, network clients, runtime side effects |
| `stores/*Store.ts` | Client-only store hook/factory + resettable state/actions ([Zustand](../libraries/zustand.md)) | `initialState`, narrow pure state helpers | Remote server-cache mirrors, JSX, raw HTTP calls |
| `lib/*.ts` | Pure, deterministic helper functions + types | Private pure sub-helpers, hoisted `Intl.*` formatters | React hooks/JSX, network I/O, domain entities (when in `shared/lib/`) |
| `types/*.ts` | Erased compile-time `type`/`interface` contracts only | Internal helper types | Runtime values, enums/classes, duplicate hand-written types for Zod-owned contracts ([TypeScript](../../shared/typescript.md)) |

### Thin route composing decoupled sibling features

```tsx
import { lazy, Suspense, useState } from 'react';
import { AccountSwitcher } from '@/features/account-switcher/components/AccountSwitcher';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';

const InvoicePanel = lazy(() => import('@/features/invoices/components/InvoicePanel'));

const ACCOUNTS = [
  { id: 'acct-north', label: 'North Region' },
  { id: 'acct-south', label: 'South Region' },
] as const;

export function BillingWorkspaceRoute() {
  const [accountId, setAccountId] = useState<string>(ACCOUNTS[0].id);

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-slate-900">Workspace Billing</h1>
          <p className="text-sm text-slate-600">Review regional account statements and payment status.</p>
        </div>
        <AccountSwitcher
          accounts={ACCOUNTS}
          selectedAccountId={accountId}
          onSelectAccount={setAccountId}
        />
      </header>

      <ErrorBoundary resetKeys={[accountId]}>
        <Suspense
          fallback={
            <div className="h-48 w-full animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none" />
          }
        >
          <InvoicePanel accountId={accountId} />
        </Suspense>
      </ErrorBoundary>
    </main>
  );
}
```

### Mechanical layer and slice boundaries in ESLint Flat Config

```ts
import js from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config'; // ESLint >= 9.22.0
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh'; // Vite HMR
import tseslint from 'typescript-eslint';

type RestrictedPattern = { group: string[]; message: string };

// Keep project-wide deprecated-API path restrictions (see typescript.md) in a shared array
// and compose layer + role pattern arrays per zone—Flat Config replaces (never merges)
// `no-restricted-imports` across matching blocks.
const restrictedPaths: { name: string; importNames?: string[]; message: string }[] = [];

const sharedLayerPatterns: RestrictedPattern[] = [
  {
    group: ['@/features/**', '@/routes/**', '@/app/**', '../**/features/**', '../**/routes/**', '../**/app/**'],
    message: 'Architecture violation: shared/ must stay domain-agnostic and never import from features/, routes/, or app/.',
  },
];

const featureLayerPatterns: RestrictedPattern[] = [
  {
    group: ['@/routes/**', '@/app/**', '../**/routes/**', '../**/app/**'],
    message: 'Architecture violation: features/ must not import upward from routes/ or app/.',
  },
  {
    group: ['@/features/*/*'],
    message: 'Do not reach into sibling feature internals; compose upward in routes/ or use an explicit contract.',
  },
];

const noReactPatterns: RestrictedPattern[] = [
  {
    group: ['react', 'react/*', 'react-dom', 'react-dom/*'],
    message: 'Keep api/, schemas/, and lib/ modules framework-free (no React imports).',
  },
];

const noRawTransportPatterns: RestrictedPattern[] = [
  {
    group: ['axios', '@/shared/api/httpClient', '../**/api/httpClient'],
    message: 'Keep raw HTTP transport in api/ modules—never import axios or httpClient from UI, routes, schemas, or lib.',
  },
];

const restrictImports = (...patternGroups: RestrictedPattern[][]): Linter.RulesRecord => ({
  'no-restricted-imports': [
    'error',
    { paths: restrictedPaths, patterns: patternGroups.flat() },
  ],
});

export default defineConfig(
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  reactRefresh.configs.vite,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      // Enables type-aware rules such as @typescript-eslint/no-deprecated (see typescript.md).
      parserOptions: { projectService: true },
    },
    rules: restrictImports(),
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: restrictImports(sharedLayerPatterns),
  },
  {
    files: ['src/shared/api/**/*.{ts,tsx}'],
    rules: restrictImports(sharedLayerPatterns, noReactPatterns),
  },
  {
    files: ['src/shared/{schemas,lib}/**/*.{ts,tsx}'],
    rules: restrictImports(sharedLayerPatterns, noReactPatterns, noRawTransportPatterns),
  },
  {
    files: ['src/shared/ui/**/*.{ts,tsx}'],
    rules: restrictImports(sharedLayerPatterns, noRawTransportPatterns),
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: restrictImports(featureLayerPatterns),
  },
  {
    files: ['src/features/*/api/**/*.{ts,tsx}'],
    rules: restrictImports(featureLayerPatterns, noReactPatterns),
  },
  {
    files: ['src/features/*/{schemas,lib}/**/*.{ts,tsx}'],
    rules: restrictImports(featureLayerPatterns, noReactPatterns, noRawTransportPatterns),
  },
  {
    files: ['src/features/*/components/**/*.{ts,tsx}'],
    rules: restrictImports(featureLayerPatterns, noRawTransportPatterns),
  },
  {
    files: ['src/routes/**/*.{ts,tsx}'],
    rules: {
      ...restrictImports(noRawTransportPatterns),
      // Uncomment if using React Router framework exports—always preserve allowConstantExport: true:
      // 'react-refresh/only-export-components': ['error', {
      //   allowConstantExport: true,
      //   allowExportNames: ['loader', 'action', 'meta', 'links', 'headers'],
      // }],
    },
  },
);
```

### Mechanical cycle detection (ESLint or CI)

```ts
// Add to eslint.config.ts (inside defineConfig(...)) to catch intra-layer & intra-feature cycles:
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';

const cycleCheckConfig = {
  files: ['src/**/*.{ts,tsx}'],
  plugins: { 'import-x': importX },
  settings: {
    // Point at tsconfig.app.json + tsconfig.node.json on Vite split-solution configs (or './tsconfig.json' for single-tsconfig repos).
    'import-x/resolver-next': [
      createTypeScriptImportResolver({ project: ['./tsconfig.app.json', './tsconfig.node.json'] }),
    ],
  },
  rules: {
    // Set maxDepth (e.g., 4) on very large repos if graph traversal slows editor linting,
    // and pair with a full-graph CI check such as `dpdm` or `dependency-cruiser`.
    'import-x/no-cycle': ['error', { ignoreExternal: true }],
  },
};
```

```bash
# Fast standalone CI check (ignores erased `import type` cycles with -T; fails on runtime cycles):
npx dpdm --no-warning --no-tree --exit-code circular:1 -T src/main.tsx
```

## Verification and references

- Run `eslint .` with composed layer- and role-scoped `no-restricted-imports` (or `eslint-plugin-boundaries`), run cycle detection (`import-x/no-cycle`, `dpdm --no-warning --no-tree --exit-code circular:1 -T <entry>`, or `dependency-cruiser`), and run `tsc --noEmit` to verify zero upward imports, cross-feature leaks, role-boundary violations, circular dependencies, or broken contracts.
- Inspect `vite build` output when adding routes or shared modules to confirm route-level `React.lazy` chunks split cleanly and `shared/` stays free of mega-barrel bloat.
- Sibling references: [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Performance](performance.md), [Security](security.md), [Release & Deployment](release-and-deployment.md), [Testing](testing.md), [Accessibility](../design/accessibility.md), [UI Craft](../design/ui-craft.md), [Internationalization (i18n)](../design/i18n.md), [JavaScript](../../shared/javascript.md), [TypeScript](../../shared/typescript.md), [Storybook](../libraries/storybook.md), [Navigate the codebase](../../../../RULES.md#navigate-the-codebase).
- Maintainer and ecosystem references: [Thinking in React](https://react.dev/learn/thinking-in-react), [React Server and Client Components](https://react.dev/reference/rsc/use-client), [ESLint Configuration Files (`defineConfig`)](https://eslint.org/docs/latest/use/configure/configuration-files), [ESLint `no-restricted-imports`](https://eslint.org/docs/latest/rules/no-restricted-imports), [`eslint-plugin-import-x` `no-cycle`](https://github.com/un-ts/eslint-plugin-import-x/blob/master/docs/rules/no-cycle.md), [`dpdm`](https://github.com/acrazing/dpdm), [Feature-Sliced Design](https://feature-sliced.design/).
