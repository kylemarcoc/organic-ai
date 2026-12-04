---
trigger: model_decision
description: "JavaScript guardrails: apply when planning, writing, or reviewing ES6+/ECMAScript runtime semantics in .js/.mjs/.cjs/.ts/.tsx modules, ESM hygiene, async/cancellation, immutability, collections, or target/Baseline compatibility."
---

# Modern JavaScript Guardrails

## Scope and ownership

Modern JavaScript owns ECMAScript runtime semantics (ES2015–ES2026), module hygiene, async concurrency and cancellation, immutability and cloning, prototype-safe data structures, coercion/numeric/date/regex safety, target/Baseline compatibility, and baseline JS lint hygiene across browser, Node, and framework-agnostic modules.

Adjacent domains belong to sibling guardrails: [TypeScript](typescript.md) owns static types, `.ts`/`.tsx` defaults, `unknown` catch narrowing, `import type`, `satisfies`, `readonly`, `@deprecated` inspection, `@typescript-eslint/no-deprecated`, and `no-restricted-imports`; [Architecture](../frontend/engineering/architecture.md) owns feature-first DAGs, anti-barrels, circular TDZ, path aliases, workspace `exports`, and ESLint Flat Config (`defineConfig` from `'eslint/config'`); [Error Handling](../frontend/engineering/error-handling.md) owns `AppError`, `{ cause }`, `ErrorBoundary`, `AbortError` handling, and unhandled rejection hooks; [Performance](../frontend/engineering/performance.md) owns network-waterfall avoidance, bundle splitting, and observer/timer cleanup; [Security](../frontend/engineering/security.md) owns XSS/DOM sinks, `eval`/`new Function`, URL protocol allowlists, and untrusted JSX prop spreading; [Routing & URL State](../frontend/engineering/routing-and-url-state.md) and [Zod](zod.md) own `URLSearchParams` cloning and boundary/query-string coercion; [React](../frontend/libraries/react.md) owns component rendering and state rules; and [Maintain quality](../../../RULES.md#maintain-quality) owns shallow control flow, guard clauses, and dead-code removal.

## Guardrails

### Do

- **Gate modern APIs on verified target and Baseline support:** declare an active Node LTS `engines` floor in `package.json` for new projects, and check `tsconfig.json` `target`/`lib`, `package.json` `engines`, and Browserslist/Baseline before emitting newer APIs:
  - *Broadly available (ES2022–ES2023 + `structuredClone`, still verify `tsconfig` `lib`):* `Object.hasOwn`, non-mutating array methods (`toSorted`, `toReversed`, `toSpliced`, `with`), and `structuredClone()`.
  - *Newer ECMAScript & Web APIs (ES2024–ES2026; verify runtime/Baseline support or polyfill before using):* `Object.groupBy`/`Map.groupBy`, `Promise.withResolvers`, ES2025 `Set` composition methods / Iterator helpers / `Promise.try` / `RegExp.escape` / Import Attributes, ES2026 `Error.isError` / `Array.fromAsync` / `Map.prototype.getOrInsert` / `Uint8Array` base64-hex / `Math.sumPrecise`, `using`/`await using` (uneven engine support), and `AbortSignal.any`/`AbortSignal.timeout`.
- **Keep ESM modules static, named, and side-effect-free:** use static `import`/`export`, prefer named exports outside framework-mandated defaults (configs, route modules, `React.lazy`), use `node:` specifiers in Node scripts/tooling, and avoid hidden import-time side effects or mutable module-level singletons (see [Architecture](../frontend/engineering/architecture.md) for barrel and DAG rules).
- **Choose explicit async combinators and cancellation paths:** use `Promise.all` for fail-fast parallel work (per [Performance](../frontend/engineering/performance.md)), `Promise.allSettled` for partial resilience, and `Promise.race`/`Promise.any` paired with `AbortSignal` cleanup for losing branches; use `for...of` or bounded concurrency rather than `forEach(async ...)` or `new Promise(async ...)`; use `return await` inside `try/catch` so rejections are caught locally; and combine caller cancellation with timeouts via `AbortSignal.any([signal, AbortSignal.timeout(ms)])` when supported (see [Error Handling](../frontend/engineering/error-handling.md) for `AbortError` and `{ cause }` propagation).
- **Copy before sorting or mutating shared arrays and objects:** prefer non-mutating array methods (`toSorted()`, `toReversed()`, `toSpliced()`, `with()`) when the project's `tsconfig` `lib` and runtime targets include ES2023+, or shallow copies (`[...items].sort(...)`) on older targets; use `structuredClone()` over lossy `JSON.parse(JSON.stringify(...))` when deep-cloning data (noting functions, DOM nodes, and Symbols are not cloneable).
- **Use prototype-safe property checks and collections:** check own properties with `Object.hasOwn(obj, key)` (ES2022+); store arbitrary or untrusted dynamic string keys (including prototype keys such as `constructor`, `toString`, or `__proto__`) in a `Map` or `Object.create(null)` dictionary; and use `Set` for repeated dynamic membership lookups inside loops.
- **Keep equality, fallback, and numeric math explicit:** compare with `===`/`!==` (and `Object.is` when `NaN` or `-0` matters); prefer `??` over `||` whenever `0`, `""`, `NaN`, or `false` are valid values; validate numbers with `Number.isFinite`, `Number.isNaN`, and explicit radix `Number.parseInt(value, 10)`; and represent currency or exact decimal quantities as integer minor units or with a decimal library (see [Routing & URL State](../frontend/engineering/routing-and-url-state.md) and [Zod](zod.md) for boundary coercion).
- **Keep dates, composition, and regular expressions safe and predictable:** reuse hoisted `Intl.DateTimeFormat`/`Intl.NumberFormat` instances (use bounded `(locale, options)` caches with explicit `locale`/`timeZone` pinning in multi-locale apps per [Internationalization (i18n)](../frontend/design/i18n.md)) and store/exchange timestamps as ISO-8601 UTC strings or epoch milliseconds instead of ambiguous `Date` parsing or in-place mutation; favor plain functions, closures, and modules over deep `class` inheritance (reserving `class` for `Error` subclasses, `Symbol.dispose` resource owners, or framework contracts); and escape untrusted dynamic regex inputs (`RegExp.escape` when supported or explicit metacharacter escaping) while avoiding catastrophic backtracking (ReDoS) or shared stateful `/g`/`/y` `RegExp` instances.
- **Enforce baseline syntax hygiene and single-formatter discipline:** enable `@eslint/js` `js.configs.recommended`, `no-var`, `prefer-const`, and `eqeqeq` (matching project convention) inside the Flat Config owned by [Architecture](../frontend/engineering/architecture.md) and paired with [TypeScript](typescript.md), and configure **one** formatter (Prettier or Biome—never overlapping formatters).

### Don't

- **Never emit ES2024–ES2026 or newer Web APIs** without verifying `tsconfig` `target`/`lib`, `package.json` `engines`, and Browserslist/Baseline support.
- **Never trigger hidden import-time side effects** or share mutable module-level singletons across requests or tests.
- **Never pass an `async` callback to `Array.prototype.forEach` or `new Promise(...)`,** or omit `return await` inside a `try/catch` that must catch rejections.
- **Never mutate shared arrays or objects in place,** or rely on `JSON.parse(JSON.stringify(...))` for deep cloning.
- **Never index plain objects with untrusted dynamic keys** or run repeated `Array.prototype.includes` scans inside loops when a `Map` or `Set` belongs there.
- **Never use `||` for defaults when `0`, `""`, `NaN`, or `false` are valid,** use unguarded loose equality, omit the radix on `Number.parseInt`, or compute currency with binary floats.
- **Never parse locale-ambiguous date strings, construct `Intl.*` formatters inside hot loops, interpolate unescaped input into `new RegExp(...)`, or share stateful `/g`/`/y` regex instances.**

## Minimal patterns

### Partial-resilience fan-out with composed `AbortSignal`

```js
export async function fetchSummaries(urls, { signal, timeoutMs = 5000 } = {}) {
  const combined = signal
    ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs);

  const results = await Promise.allSettled(
    urls.map(async (url) => {
      const response = await fetch(url, { signal: combined });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      return response.json();
    }),
  );

  // Propagate caller cancellation explicitly instead of masking it as partial/empty data.
  signal?.throwIfAborted();

  const items = [];
  const errors = [];
  for (const entry of results) {
    if (entry.status === 'fulfilled') {
      items.push(entry.value);
    } else {
      errors.push(entry.reason);
    }
  }
  return { items, errors };
}
```

### Prototype-safe `Map` lookup, non-mutating sort, and `??` fallback

```js
export function rankItems(items, weightEntries, fallbackWeight = 0) {
  const weights = new Map(weightEntries);

  return items.toSorted((a, b) => {
    const scoreA = weights.get(a.key) ?? fallbackWeight;
    const scoreB = weights.get(b.key) ?? fallbackWeight;
    return scoreB - scoreA;
  });
}

export function readOwnSetting(config, key, fallback) {
  return Object.hasOwn(config, key) ? (config[key] ?? fallback) : fallback;
}
```

### Hoisted `Intl.NumberFormat` and `structuredClone` snapshot

```js
const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatMinorUnits(cents) {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('Expected integer minor units');
  }
  return usdFormatter.format(cents / 100);
}

export function snapshotDraft(draft) {
  return structuredClone(draft);
}
```

## Verification and references

- Run ESLint (with `@eslint/js` `js.configs.recommended`, `no-var`, `prefer-const`, and `eqeqeq`), `tsc --noEmit` to verify `target`/`lib` compatibility, and unit tests covering async cancellation, partial failures, falsy defaults (`0`/`""`/`false`), and prototype-key inputs.
- Skill and sibling references: [TypeScript](typescript.md), [Architecture](../frontend/engineering/architecture.md), [Error Handling](../frontend/engineering/error-handling.md), [Performance](../frontend/engineering/performance.md), [Security](../frontend/engineering/security.md), [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [Internationalization (i18n)](../frontend/design/i18n.md), [Zod](zod.md), [React](../frontend/libraries/react.md), [Maintain quality](../../../RULES.md#maintain-quality).
- Maintainer and standards docs: [MDN JavaScript Reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference), [TC39 Finished Proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md), [Web Platform Baseline](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility), [ESLint Rules Reference (`@eslint/js`)](https://eslint.org/docs/latest/rules/).
