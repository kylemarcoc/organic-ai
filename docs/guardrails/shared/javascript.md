---
trigger: model_decision
description: "JavaScript guardrails: ES2015+ runtime semantics, ESM hygiene, async cancellation, immutability, collections, and Baseline/target compatibility."
---

# Modern JavaScript Guardrails

## Scope and ownership

Modern JavaScript owns ECMAScript runtime semantics (ES2015–ES2026), static ESM hygiene, async concurrency/cancellation, immutability, prototype-safe collections, numeric/date/regex safety, and Baseline/target compatibility.

Adjacent: [TypeScript](typescript.md), [Architecture](../frontend/engineering/architecture.md), [Error Handling](../frontend/engineering/error-handling.md), [Performance](../frontend/engineering/performance.md), [Security](../frontend/engineering/security.md), [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [Zod](zod.md), [Internationalization (i18n)](../frontend/design/i18n.md).

## Guardrails

### Do

- **Gate APIs on target and Baseline:** declare an active Node LTS `engines.node` floor in `package.json` (used as local/CI tooling floor for browser-only SPAs) and check `tsconfig` `target`/`lib` and Browserslist/Baseline before using ES2022–ES2023 (`Object.hasOwn`, `toSorted`/`toReversed`/`toSpliced`/`with`, `structuredClone()`) or ES2024–ES2026/Web APIs (`Object.groupBy`/`Map.groupBy`, `Promise.withResolvers`, ES2025 `Set` methods/Iterator helpers/`Promise.try`/`RegExp.escape`/Import Attributes, ES2026 `Error.isError`/`Map.prototype.getOrInsert`/`Uint8Array` base64-hex/`Math.sumPrecise`, uneven partial engine support for `using`/`await using` and `Array.fromAsync` before full Baseline availability, and `AbortSignal.any`/`AbortSignal.timeout`).
- **Keep ESM static, named, side-effect-free:** use static `import`/`export`, named exports (except framework defaults: configs, routes, `React.lazy`), and `node:` specifiers in Node scripts ([Architecture](../frontend/engineering/architecture.md)).
- **Use explicit async combinators & cancellation:** pair `Promise.all` (fail-fast), `Promise.allSettled` (partial resilience), and `Promise.race`/`Promise.any` with `AbortSignal` cleanup; use `for...of`/bounded concurrency, `return await` in `try/catch`, and `AbortSignal.any([signal, AbortSignal.timeout(ms)])` ([Error Handling](../frontend/engineering/error-handling.md)).
- **Copy before sorting/mutating:** prefer ES2023+ `toSorted`/`toReversed`/`toSpliced`/`with` (or `[...items].sort(...)` on older targets) and `structuredClone()` (note: functions, DOM nodes, and Symbols are not cloneable).
- **Use prototype-safe lookups & collections:** check own keys via `Object.hasOwn(obj, key)` (ES2022+), store dynamic/untrusted keys (`constructor`, `toString`, `__proto__`) in `Map`/`Object.create(null)`, and use `Set` for loop membership checks.
- **Keep equality, fallbacks & math explicit:** use `===`/`!==` (`Object.is` for `NaN`/`-0`), `??` when `0`/`""`/`NaN`/`false` are valid, `Number.isFinite`/`Number.isNaN`, radix `Number.parseInt(v, 10)`, and integer minor units or a decimal library for currency ([Zod](zod.md), [Routing & URL State](../frontend/engineering/routing-and-url-state.md)).
- **Keep dates, composition & regexes safe:** hoist `Intl.DateTimeFormat`/`Intl.NumberFormat` (bounded `(locale, options)` caches with pinned `locale`/`timeZone` per [i18n](../frontend/design/i18n.md)); exchange ISO-8601 UTC or epoch ms; favor functions/closures over deep `class` trees (reserve `class` for `Error`, `Symbol.dispose`, framework contracts); escape untrusted regex input (`RegExp.escape` or manual) without ReDoS.
- **Configure JS lint & one formatter:** enable `@eslint/js` `js.configs.recommended`, `no-var`, `prefer-const`, `eqeqeq` in Flat Config ([Architecture](../frontend/engineering/architecture.md)) with **one** formatter (Prettier or Biome).

### Don't

- **Never pass `async` callbacks to `Array.prototype.forEach` or `new Promise(...)`,** omit `return await` inside a catching `try/catch`, or mask caller cancellation as partial data.
- **Never share mutable module-level singletons across requests/tests** or use `JSON.parse(JSON.stringify(...))` for deep cloning.
- **Never index plain objects with untrusted dynamic keys** or scan arrays with `includes()` inside hot loops.
- **Never use `||` when `0`, `""`, `NaN`, or `false` are valid,** omit `Number.parseInt` radix, or compute currency with floats.
- **Never parse locale-ambiguous date strings, mutate `Date` in place, allocate `Intl.*` in loops, interpolate unescaped input into `new RegExp(...)`, or share stateful `/g`/`/y` regexes.**

## Minimal patterns

### Partial-resilience fan-out with composed `AbortSignal`

```js
export async function fetchSummaries(urls, { signal, timeoutMs = 5000 } = {}) {
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
  const results = await Promise.allSettled(
    urls.map(async (url) => {
      const res = await fetch(url, { signal: combined });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      return res.json();
    }),
  );
  signal?.throwIfAborted(); // Propagate caller cancel instead of returning partial data.

  const items = [];
  const errors = [];
  for (const entry of results) {
    if (entry.status === 'fulfilled') items.push(entry.value);
    else errors.push(entry.reason);
  }
  return { items, errors };
}
```

### Prototype-safe `Map` lookup, non-mutating sort, and hoisted `Intl`

```js
const usdFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function rankItems(items, weightEntries, fallbackWeight = 0) {
  const weights = new Map(weightEntries);
  return items.toSorted((a, b) => (weights.get(b.key) ?? fallbackWeight) - (weights.get(a.key) ?? fallbackWeight));
}

export function readOwnSetting(config, key, fallback) {
  return Object.hasOwn(config, key) ? (config[key] ?? fallback) : fallback;
}

export function formatMinorUnits(cents) {
  if (!Number.isSafeInteger(cents)) throw new RangeError('Expected integer minor units');
  return usdFormatter.format(cents / 100);
}
```

## Verification and references

- Run ESLint, `tsc --noEmit` for `target`/`lib` compatibility, and unit tests for `AbortSignal` cancellation, partial failures, falsy defaults (`0`/`""`/`false`), and prototype keys (`__proto__`, `constructor`).
- Docs: [MDN JavaScript Reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference), [Web Platform Baseline](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility), [TC39 Finished Proposals](https://github.com/tc39/proposals/blob/main/finished-proposals.md).
