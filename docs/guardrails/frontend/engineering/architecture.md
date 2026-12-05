---
trigger: model_decision
description: "React architecture guardrails: directory topology, one-way DAG, per-file cohesion, hook/helper placement, anti-barrels, path aliases, cycles, SSR/RSC, and ESLint import rules."
---

# React Architecture Guardrails

## Scope and ownership

Owns folder topology, feature/module boundaries, per-file cohesion and anatomy, one-way dependency DAG, hook/helper placement, barrel/alias discipline, SSR/RSC boundaries, and scale graduation. Preserve an existing repo's established layout and conventions first ([AGENTS.md](../../../../AGENTS.md#react-projects)).

Adjacent: [Routing & URL State](routing-and-url-state.md), [Error Handling](error-handling.md), [Performance](performance.md), [Security](security.md), [JavaScript](../../shared/javascript.md), [TypeScript](../../shared/typescript.md), and [State and data ownership](../../README.md#state-and-data-ownership).

## Guardrails

### Do

- **Default multi-workflow apps to Unidirectional Feature-First Vertical Slices (`app` / `routes` → `features` → `shared`):**
  - `src/app/`: root providers, router wiring, startup public env check ([Zod](../../shared/zod.md)), and cross-feature logout/session-switch cleanup ([Security](security.md)).
  - `src/routes/`: thin route shells—URL/search-param parsing, `React.lazy` + `<Suspense>` + route `<ErrorBoundary resetKeys>`, page titles/landmarks, and feature composition.
  - `src/features/<feature>/`: self-contained slices (`components/`, `api/`, `queries/`, `schemas/`, `hooks/`, `stores/`, colocated `*.test.ts(x)`). Deleting a slice must leave zero orphaned domain logic globally.
  - `src/shared/`: strictly domain-agnostic primitives (`ui/`, `api/`, `config/`, `errors/`, `lib/`, `hooks/`, `types/`). Promote into `shared/` only after **Rule of Three** domain-free reuse across independent features.
- **Enforce a strict one-way DAG and zero runtime circular imports** (including intra-feature, intra-`shared/`, and barrel cycles). Break cycles by extracting shared contracts/pure helpers into a leaf module or inverting control via callbacks; use `import type` with `verbatimModuleSyntax` ([TypeScript](../../shared/typescript.md)) so type-only links never create TDZ hazards.
- **Decouple sibling features and compose upward in `routes/`.** Never reach into another feature's internals (`features/billing` ↛ `features/inventory/*`); coordinate in the owning route via props, slots/`children`, or URL search params. When 3+ features share a core read model (e.g., `SessionUser`), expose a minimal read-only contract module—or graduate to an `entities/` layer (FSD).
- **Keep routes and UI free of raw transport and unvalidated boundaries.** Put HTTP in `api/`, cache keys/options in `queries/`, and runtime schemas in `schemas/`. Scope React Context to the narrowest subtree rather than stacking feature providers in `app/`.
- **Scope `hooks/` strictly to stateful or effectful React composition.** Keep feature `use*` hooks in `features/<feature>/hooks/` (colocated `use*.test.ts`) and domain-agnostic hooks in `shared/hooks/` (Rule of Three). Keep hook-free pure functions in `lib/`, server caches in `queries/`, cross-feature client state in `stores/`, and JSX in `components/*.tsx`.
- **Use consistent naming:** `kebab-case` route/feature dirs, `PascalCase` components (`ProfileForm.tsx`), `use*` custom hooks (`useOnlineStatus.ts`), `.tsx` only with JSX, `on*` callback props, `handle*` local handlers, and colocated matching tests (`ProfileForm.test.tsx`).
- **Keep files cohesive and Fast Refresh–safe:** Default to one primary exported component or `use*` hook matching filename (multiple exports allowed only for tightly coupled compound families sharing internal context, e.g., `Dialog*`, or companion hooks sharing one private subscription). In `.tsx` files, export **only** React components and erased TS types—move `Context` + consumer hooks, `cva()` builders, schemas, queries, stores, runtime constants, and pure helpers to `.ts` modules so Vite Fast Refresh (`eslint-plugin-react-refresh`) stays intact. Split on behavioral boundaries (second consumer, non-trivial state/effects, independent test/story, distinct responsibility)—not arbitrary line counts; keep small single-consumer helpers/sub-parts colocated.
- **Follow top-down intra-file anatomy** (honoring repo formatter/lint first): (1) line-1 framework directives (`'use client'`, `'use server'`), grouped imports (guard/side-effect → external → `@/*` → `./*`/`../*`, using `import type`), (2) module types and hoisted static constants (no mutable module singletons), (3) primary named export matching filename, (4) file-local helpers (hoisted `function` declarations) or tiny presentational sub-parts at bottom. Inside components: hooks/derived values → handlers/effects → early-return guards → JSX `return`.
- **Practice strict anti-barrel and path-alias discipline:** Use one root alias (`@/*` → `./src/*` aligned across `tsconfig`, bundler, and `vitest.config.ts`) for cross-layer imports and relative paths (`./*`, `../*`) inside a slice (or preserve relative imports in existing alias-free repos). Import shared modules directly (`@/shared/ui/StatusBadge`); if a feature exposes `index.ts`, export only route-facing entries and never import it from inside that feature.
- **Guard SSR/RSC boundaries:** Protect server-only modules (DB clients, credentials, internal SDKs) with `import 'server-only'`, push `'use client'` to interactive leaves, pass only serializable props across Server → Client, and isolate client stores and `QueryClient` per request.
- **Right-size and graduate with scale:**
  - *1–3 routes:* colocate under `src/routes/<route>/` without empty `features/` scaffolding.
  - *Feature-Sliced Design (FSD):* top-down layers (`app` → `pages` → `widgets` → `features` → `entities` → `shared`), zero same-layer cross-slice imports, public slice APIs only.
  - *Clean / Hexagonal:* keep `domain/` and `application/` pure TS (zero `react`/`axios`/router imports); point adapters inward to `application/ports/`.
  - *Monorepos (`apps/*`, `packages/*`):* consume packages strictly via `package.json` `exports` subpaths (`@org/ui/button`)—never `../../packages/*/src/*`—and forbid `packages/*` → `apps/*`.
- **Enforce boundaries and cycles mechanically:** Use `defineConfig` from `'eslint/config'` (`ESLint >= 9.22.0`; not `@deprecated` `tseslint.config()`) with composed `no-restricted-imports` patterns (or `eslint-plugin-boundaries` for relative sibling-slice enforcement), paired with `eslint-plugin-import-x` (`import-x/no-cycle` with `ignoreExternal: true` + `eslint-import-resolver-typescript`) or CI graph checks (`dpdm` / `dependency-cruiser`), plus `tsc --noEmit`.

### Don't

- **Never organize medium-to-large apps into flat role buckets** (`src/components/`, `src/hooks/`, `src/services/`, `src/utils/` mixing unrelated domains) unless matching a small existing repo's convention.
- **Never mask circular TDZ bugs with lazy `require()` or dynamic-import workarounds.**
- **Never create `shared/index.ts`, `shared/ui/index.ts`, or `components/index.ts` mega-barrels** (bloat Vite cold starts/Vitest transforms, hurt tree-shaking, cause circular TDZ `ReferenceError`s).
- **Never leak domain entities** (`Invoice`, `Checkout`, `WorkspaceAccount`) into `shared/lib/` or `shared/ui/`, or feature-coupled hooks into `shared/hooks/`.
- **Never stack feature-specific mutable Context providers in `src/app/` ("Provider Hell")** or duplicate state across Context, stores, and query caches.
- **Never suppress architectural `no-restricted-imports`, `boundaries/*`, or cycle-check rules** via `eslint-disable` or overrides.

## Minimal patterns

### Reference Feature-First layout and dependency flow

```text
# One-way DAG: app/ -> routes/ -> features/<slice>/ -> shared/
src/
├── app/                              # AppProviders.tsx, router.tsx, session cleanup
├── routes/                           # Thin route shells (URL state + feature composition)
├── features/<slice>/                 # Self-contained vertical slice
│   ├── api/<slice>Api.ts             # Transport + Zod boundary parsing
│   ├── components/<Name>.tsx         # + colocated <Name>.test.tsx
│   ├── hooks/use<Name>.ts            # Feature-scoped stateful React hook (.ts)
│   ├── queries/<slice>Queries.ts     # Key factory + queryOptions
│   ├── schemas/<slice>Schema.ts      # Zod contracts + z.infer types
│   └── stores/<slice>Store.ts        # Feature client-only UI store
└── shared/                           # Domain-agnostic primitives (Rule of Three)
    ├── api/httpClient.ts
    ├── config/env.ts
    ├── errors/appError.ts
    ├── hooks/useOnlineStatus.ts
    ├── lib/formatCurrency.ts         # Pure generic helper (zero React/domain)
    ├── types/pagination.ts           # Erased compile-time types only
    └── ui/{ErrorBoundary,StatusBadge}.tsx  # Direct imports, no mega-barrel
```

### Per-file content boundaries by role

| Role | Primary exports | Allowed private internals | Must not contain |
| --- | --- | --- | --- |
| `app/*.ts(x)` | Root providers, router, startup env/session cleanup | Composition helpers, top-level fallback | Feature business logic, stacked feature Contexts |
| `routes/*Route.tsx` | Single route shell (+ framework `loader`/`action`/`error`) | Layout glue, `React.lazy` declarations | Raw `axios`/`fetch`, domain logic, inline Zod schemas |
| `components/*.tsx` | One component (or compound family) + erased prop types | Small single-consumer sub-parts, pure UI formatters, hoisted constants | Unrelated components, exported `Context`/hooks/`cva()`/stores/schemas/constants (breaks Fast Refresh), raw transport |
| `shared/ui/*.tsx` | One domain-agnostic primitive + erased prop types | Private styling/sub-parts | Domain entities, feature imports, exported non-component values (move shared `cva()` to `.ts`) |
| `hooks/use*.ts` | One `use*` hook (or paired hooks sharing one private subscription) + types | Scoped subscribe/helper functions | JSX (`.tsx`), hook-free pure utils, bespoke `useEffect`+`fetch` server caches |
| `api/*Api.ts` | Typed transport accepting `signal?: AbortSignal` | Request/response & error mappers | React imports/hooks, component state, query cache config |
| `queries/*Queries.ts` | Key factory, `queryOptions`, mutation hooks | Narrow cache helpers | Raw JSX, unvalidated transport setup |
| `schemas/*Schema.ts` | Zod schemas, `z.infer` types, pure `parse*` helpers | Private sub-schemas, predicates | React hooks, stores, network clients, side effects |
| `stores/*Store.ts` | Client-only store + resettable actions | `initialState`, pure state helpers | Remote server-cache mirrors, JSX, raw HTTP |
| `lib/*.ts` | Pure deterministic helpers + types | Private helpers, hoisted `Intl.*` | React hooks/JSX, I/O, domain entities (in `shared/lib/`) |
| `types/*.ts` | Erased compile-time `type`/`interface` only | Helper types | Runtime values, enums/classes, hand-written Zod duplicates |

### Mechanical boundaries & cycle detection (ESLint v9.22+ Flat Config + CI)

```ts
// eslint.config.ts — Flat Config replaces (never merges) no-restricted-imports across blocks, so compose arrays per zone.
import js from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config'; // ESLint >= 9.22.0
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

type RestrictedPattern = { group: string[]; message: string };
// Add repo-wide forbidden package/path imports here; restrict() spreads them into every zone below.
const restrictedPaths: { name: string; importNames?: string[]; message: string }[] = [];

const sharedLayer: RestrictedPattern[] = [
  { group: ['@/features/**', '@/routes/**', '@/app/**', '../**/features/**', '../**/routes/**', '../**/app/**'], message: 'shared/ must not import features/, routes/, or app/.' },
];
const featureLayer: RestrictedPattern[] = [
  { group: ['@/routes/**', '@/app/**', '../**/routes/**', '../**/app/**'], message: 'features/ must not import routes/ or app/.' },
  { group: ['@/features/*/*'], message: 'Do not import sibling feature internals; compose upward in routes/.' },
];
const noReact: RestrictedPattern[] = [
  { group: ['react', 'react/*', 'react-dom', 'react-dom/*'], message: 'Keep api/, schemas/, and lib/ React-free.' },
];
const noRawTransport: RestrictedPattern[] = [
  { group: ['axios', '@/shared/api/httpClient', '../**/api/httpClient'], message: 'Keep raw HTTP transport in api/.' },
];

const restrict = (...groups: RestrictedPattern[][]): Linter.RulesRecord => ({
  'no-restricted-imports': ['error', { paths: restrictedPaths, patterns: groups.flat() }],
});

export default defineConfig(
  js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, reactRefresh.configs.vite,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } }, // required for @typescript-eslint/no-deprecated
    plugins: { 'import-x': importX },
    settings: { 'import-x/resolver-next': [createTypeScriptImportResolver({ project: ['./tsconfig.app.json', './tsconfig.node.json'] })] },
    rules: { ...restrict(), '@typescript-eslint/no-deprecated': 'error', 'import-x/no-cycle': ['error', { ignoreExternal: true }] },
  },
  { files: ['src/shared/**/*.{ts,tsx}'], rules: restrict(sharedLayer) },
  { files: ['src/shared/api/**/*.{ts,tsx}'], rules: restrict(sharedLayer, noReact) },
  { files: ['src/shared/{schemas,lib}/**/*.{ts,tsx}'], rules: restrict(sharedLayer, noReact, noRawTransport) },
  { files: ['src/shared/ui/**/*.{ts,tsx}'], rules: restrict(sharedLayer, noRawTransport) },
  { files: ['src/features/**/*.{ts,tsx}'], rules: restrict(featureLayer) },
  { files: ['src/features/*/api/**/*.{ts,tsx}'], rules: restrict(featureLayer, noReact) },
  { files: ['src/features/*/{schemas,lib}/**/*.{ts,tsx}'], rules: restrict(featureLayer, noReact, noRawTransport) },
  { files: ['src/features/*/components/**/*.{ts,tsx}'], rules: restrict(featureLayer, noRawTransport) },
  { files: ['src/routes/**/*.{ts,tsx}'], rules: restrict(noRawTransport) }, // If RR framework exports used, configure react-refresh allowExportNames with allowConstantExport: true
);
```

```bash
# Fast CI cycle check (-T ignores erased `import type` cycles; fails on runtime cycles):
npx dpdm --no-warning --no-tree --exit-code circular:1 -T src/main.tsx
```

## Verification and references

- Run `eslint .`, cycle detection (`import-x/no-cycle`, `dpdm`, or `dependency-cruiser`), `tsc --noEmit` ([Navigate the codebase](../../../../RULES.md#navigate-the-codebase)), and inspect `vite build` output to confirm clean `React.lazy` route chunks without mega-barrel bloat.
- Docs: [Thinking in React](https://react.dev/learn/thinking-in-react), [ESLint `defineConfig`](https://eslint.org/docs/latest/use/configure/configuration-files), [Feature-Sliced Design](https://feature-sliced.design/).
