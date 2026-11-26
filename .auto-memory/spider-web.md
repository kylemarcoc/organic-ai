# Spider Web

## Spider Web with TypeScript 7

Use the current [tracer](../.agents/skills/spider-web/scripts/trace-imports.cjs)
when the target project exposes the TypeScript 7 sync API. On 2026-11-25, a
run against Eight Burgers' `apps/web/tsconfig.json` with TypeScript 7.0.2
resolved `StoreSettingsManager`'s `@/shared/lib/api-error` import and found
its feature entry point and test as direct importers. The previous tracer
failed at `getParsedCommandLineOfConfigFile` on the same compiler version.
Use the [scoped search fallback](../.agents/skills/spider-web/SKILL.md#trace-imports-when-useful)
when the helper is unavailable or an edge is unresolved.

The tracer now uses the TypeScript 7 sync API and the compiler's resolution
trace. An isolated TypeScript 7.0.2 fixture verified inherited config,
aliases, re-exports, unresolved imports, exclusions, scoped scans, and 1,000
importers without a compatibility package. Under NodeNext, a dynamic import
of `./seed.js` resolved to `seed.ts`, while the extensionless `./seed`
failed. Preserve the native compiler's resolution decision when checking
parity with the earlier tracer. Reassess trace parsing when the compiler's
trace format changes or its native API exposes equivalent module resolution.
