---
trigger: model_decision
description: "TypeScript guardrails: .ts/.tsx boundaries, tsconfig strictness, unknown narrowing, discriminated unions, erased types, and deprecated API checks."
---

# TypeScript Guardrails

## Scope and ownership

TypeScript owns compile-time contracts across modules, schemas, API clients, tests, and configs—complementing runtime JS semantics and Zod validation.

Adjacent: [JavaScript](javascript.md), [Zod](zod.md) (boundary parsing & `z.infer`), [Error Handling](../frontend/engineering/error-handling.md), [React](../frontend/libraries/react.md) (`@types/react`).

## Guardrails

### Do

- **Enable `strict` and aligned module settings:** set `strict: true`, `isolatedModules: true`, matching `moduleResolution` (`"bundler"` for Vite/Next vs. `"nodenext"` for Node ESM), `noUncheckedIndexedAccess` where adopted, `noUnusedLocals`/`noUnusedParameters` (or `@typescript-eslint/no-unused-vars`), and bundler types (`/// <reference types="vite/client" />`).
- **Enforce `.tsx` vs `.ts` boundaries:** `.tsx` strictly for JSX files; `.ts` for hooks, schemas, API modules, stores, scripts, and non-JSX tests.
- **Type untrusted boundaries as `unknown`:** type `JSON.parse()`, URL/storage values, and `catch (error: unknown)` (`useUnknownInCatchVariables` in `strict`) as `unknown`; parse external inputs via [Zod](zod.md) and narrow errors (`error instanceof Error`) before reading `.message` or rethrowing `{ cause: error }`.
- **Use discriminated unions with `never` exhaustiveness:** prefer tagged unions over optional-boolean bags; iterate typed `const` tuples or `satisfies` maps instead of `as`-casting `Object.keys`/`Object.entries` (`string`-widened keys).
- **Keep types erased, exact, and immutable:** use `import type` (`verbatimModuleSyntax` when enabled), `satisfies` for config/lookup maps without widening literals, and `readonly` collection props (`readonly Item[]`).
- **Inspect `.d.ts` for `@deprecated` and enforce lint rules:** check installed `.d.ts` before adding/copying imports, use the major version's supported replacement, and enable type-aware `@typescript-eslint/no-deprecated` and `no-restricted-imports`.

### Don't

- **Never use `any` or `@ts-ignore`** (`@ts-expect-error` only with a brief reason for broken upstream types).
- **Never suppress `@typescript-eslint/no-deprecated` or `no-restricted-imports`** via inline disables or overrides.
- **Never cast unvalidated external inputs (`as MyType`) or caught errors (`as Error`)** ([Zod](zod.md), [Error Handling](../frontend/engineering/error-handling.md)).
- **Never duplicate schema-owned types**—derive via `z.infer` / `z.input` / `z.output` in [Zod](zod.md).

## Minimal patterns

### Discriminated union state and exhaustive narrowing

```ts
export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

function assertNever(x: never): never {
  throw new Error(`Unexpected state: ${String(x)}`);
}

export function describeState<T>(state: AsyncState<T>): string {
  switch (state.status) {
    case 'idle': return 'Idle';
    case 'loading': return 'Loading';
    case 'error': return state.message;
    case 'ready': return 'Ready';
    default: return assertNever(state);
  }
}
```

## Verification and references

- Run `tsc --noEmit` (including solution configs like `tsconfig.app.json`) and type-aware lint (`@typescript-eslint/no-deprecated`, `no-restricted-imports`) after refactors or dependency updates.
- Docs: [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [TSConfig Reference](https://www.typescriptlang.org/tsconfig/).
