---
trigger: model_decision
description: "TypeScript guardrails: apply when planning, writing, or reviewing .ts/.tsx types, tsconfig strictness, file extensions, or type narrowing."
---

# TypeScript Guardrails

## Scope and ownership

TypeScript owns compile-time contracts across application modules, schemas, API clients, tests, and config files. Compile-time types complement—but never replace—runtime ECMAScript semantics ([JavaScript](javascript.md)) or runtime validation at untrusted boundaries ([Zod](zod.md)); React-specific `@types/react` event/ref aliases live in [React](../frontend/libraries/react.md).

## Guardrails

### Do

- **Enable `strict` mode and aligned module/transpile settings** (`strict: true`, `isolatedModules: true`, matching `moduleResolution` such as `"bundler"` for Vite/Next apps vs. `"nodenext"` for Node ESM packages, and `noUncheckedIndexedAccess` where adopted) in `tsconfig.json`, and run `tsc --noEmit` in every verification pass. Include bundler client types (e.g., `/// <reference types="vite/client" />` in `vite-env.d.ts`) so side-effect CSS/asset imports typecheck cleanly, and expect `Object.keys` / `Object.entries` to widen keys to `string` (iterate typed `const` tuples or `satisfies` lookup maps instead of unsafe `as` casts).
- **Enforce `.tsx` vs `.ts` boundaries:** use `.tsx` strictly for files containing JSX (components and JSX tests) and `.ts` for hooks, schemas, API modules, stores, scripts, and non-JSX tests.
- **Type untrusted boundaries as `unknown`** (including `JSON.parse()` results via `const parsed: unknown = JSON.parse(raw)`) and narrow them via [Zod](zod.md) `safeParse`/`parse` before downstream code consumes them.
- **Model mutually exclusive states with discriminated unions and exhaustiveness checks** (e.g., `{ status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: User }` with a `const _exhaustive: never = state` fallback) rather than bags of optional booleans.
- **Keep types erased and immutable where helpful:** use `import type` (with `verbatimModuleSyntax` when enabled) so type-only imports never pull runtime code into client bundles, use `satisfies` to validate lookup/config maps without widening literal types, and mark collection props `readonly` (`readonly Item[]`) to catch accidental in-place mutations at compile time.
- **Inspect installed `.d.ts` files for `@deprecated` before adding or copying imports.** Check type definitions and typecheck/lint output whenever adding new symbols, and replace deprecated APIs with the installed major version's supported alternative.
- **Enable `@typescript-eslint/no-deprecated` (with type-aware linting) and `no-restricted-imports`** in ESLint.
- **Enforce unused-code checks and narrow caught errors:** enable `noUnusedLocals` / `noUnusedParameters` (or `@typescript-eslint/no-unused-vars`) to keep dead code out, rely on `useUnknownInCatchVariables` (included in `strict: true`), and narrow `catch (error: unknown)` explicitly (e.g., `error instanceof Error`) before reading `.message` or rethrowing with `{ cause: error }`.

### Don't

- **Never use `any` or `@ts-ignore`** (`@ts-expect-error` only with a brief explanatory comment when an upstream typing bug leaves no clean fix).
- **Never suppress `@typescript-eslint/no-deprecated` or `no-restricted-imports`** via inline disable comments or overrides to keep legacy imports compiling.
- **Never cast unvalidated external JSON, URL params, or `localStorage` values with `as MyType`.**
- **Never cast caught errors with `as Error`**—narrow `unknown` errors explicitly before reading `.message` (see [Error Handling](../frontend/engineering/error-handling.md) for catch propagation rules).
- **Never duplicate hand-written types for contracts owned by a [Zod](zod.md#dont) schema**—derive types via `z.infer` / `z.input` / `z.output`.

## Minimal patterns

### Discriminated union state and exhaustive narrowing

```ts
export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

function assertNever(value: never): never {
  throw new Error(`Unexpected state: ${String(value)}`);
}

export function describeState<T>(state: AsyncState<T>): string {
  switch (state.status) {
    case 'idle':
      return 'Idle';
    case 'loading':
      return 'Loading';
    case 'error':
      return state.message;
    case 'ready':
      return 'Ready';
    default:
      return assertNever(state);
  }
}
```

## Verification and references

- Run `tsc --noEmit` across the project (and check solution configs such as `tsconfig.app.json` when present) after every refactor or dependency change.
- Inspect type definitions and lint output for `@deprecated` warnings when adding or updating imports.
- Sibling references: [JavaScript](javascript.md), [Zod](zod.md), [React](../frontend/libraries/react.md), [Architecture](../frontend/engineering/architecture.md), [Error Handling](../frontend/engineering/error-handling.md), [Navigate the codebase](../../../RULES.md#navigate-the-codebase).
- Maintainer docs: [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [TSConfig Reference](https://www.typescriptlang.org/tsconfig/).
