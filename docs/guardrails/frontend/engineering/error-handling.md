---
trigger: model_decision
description: "Error handling guardrails: Error Boundaries, async/event failure propagation, AbortError cancellation, { cause } error normalization/redaction, and guarded stale-chunk recovery."
---

# React Error Handling Guardrails

## Scope and ownership

Error handling owns the cross-cutting sanitized error contract (`code`, user-safe `message`, `{ cause }`), React `ErrorBoundary` mechanics and recovery, async/event failure propagation, cancellation vs. failure distinction, guarded stale-chunk recovery, and explicit failure/retry UI states (distinct from empty states while preserving stale data and unsaved edits).

Adjacent: [Axios](../../shared/axios.md), [Release & Deployment](release-and-deployment.md), [Security](security.md), [UI Craft](../design/ui-craft.md), [Accessibility](../design/accessibility.md), [Routing & URL State](routing-and-url-state.md), [Testing](testing.md), [React](../libraries/react.md), [TanStack Query](../libraries/tanstack-query.md), [JavaScript](../../shared/javascript.md), [TypeScript](../../shared/typescript.md).

## Guardrails

### Do

- **Scope Error Boundaries to routes and features:** wrap `getDerivedStateFromError`/`componentDidCatch` once in `shared/ui/ErrorBoundary.tsx` (or use `react-error-boundary`), compare `resetKeys` element-wise with `Object.is` in `componentDidUpdate`, and pass an `onError` telemetry hook.
- **Catch event-handler and async callback errors explicitly:** wrap async handlers in `try/catch` (or `.catch`) and route failures into visible error state—Error Boundaries only catch render, lifecycle, and constructor errors.
- **Wire React 19 root and global error hooks in `app/`:** configure `createRoot` `onCaughtError`, `onUncaughtError`, and `onRecoverableError`, plus `window` `'error'` and `'unhandledrejection'` listeners (ignoring intentional cancellations).
- **Distinguish cancellations from real failures:** check `AbortError` (`DOMException`/`Error`) and `CanceledError`/`ERR_CANCELED` (`axios.isCancel`) so intentional aborts exit quietly without error UI or defect telemetry.
- **Normalize caught `unknown` errors at boundaries:** map failures to a typed `AppError` (or transport subclass such as `HttpClientError`) carrying a stable `code`, a user-safe `message` (allowlisted, length-bounded server message on 4xx/validation; generic fallback on 5xx/network/unknown), and raw internals preserved via `{ cause }` for telemetry.
- **Render explicit failure and recovery states:** keep error/retry states distinct from empty states ([UI Craft](../design/ui-craft.md#do)), preserve visible stale data during background refresh errors, and retain unsaved form edits on save failures.
- **Guard post-deploy stale-chunk recovery:** confirm chunk/dynamic-import failure (`ChunkLoadError`, `vite:preloadError`, or dynamic-import fetch failure), gate automatic reload behind a bounded `sessionStorage` cooldown inside `try/catch`, and fall back to a manual reload prompt when recently attempted or storage is blocked.
- **Emit structured, sanitized boundary diagnostics:** include route/feature context, normalized `code`, and release ID when configured.

### Don't

- **Never leave empty `catch {}` blocks or mask API/parse failures as empty data** (`catch { return [] }`, `?? []`, or mock defaults); default fallbacks belong only on untrusted URL search params ([Routing & URL State](routing-and-url-state.md)) or corrupt local browser storage ([Zod](../../shared/zod.md)).
- **Never rely solely on a single sticky root-only Error Boundary** without route/feature isolation and a reset or retry path.
- **Never expose raw unnormalized `error.message`, stack traces, internal URLs/hostnames, tokens, cookies, or PII** in UI alerts or public telemetry.
- **Never call `window.location.reload()` unconditionally** on chunk errors, and **never stack conflicting retry loops** across transport and query layers (especially on non-idempotent mutations).

## Minimal patterns

### Typed `AppError` normalization and cancellation guard

```ts
export type AppErrorCode =
  | 'NETWORK'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'UNKNOWN';

// Store only allowlisted, length-bounded user-safe strings in `message`; preserve raw errors in `{ cause }`.
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
  }
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException || error instanceof Error) {
    if (error.name === 'AbortError' || error.name === 'CanceledError') return true;
  }
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ERR_CANCELED';
}

export function toAppError(
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.',
): AppError {
  return error instanceof AppError ? error : new AppError('UNKNOWN', fallbackMessage, { cause: error });
}
```

### Route/feature `ErrorBoundary` and guarded `vite:preloadError` recovery

Use `react-error-boundary` (`resetKeys`, `onError`, `fallbackRender`) or one shared class wrapper implementing `getDerivedStateFromError`, `componentDidCatch`, `componentDidUpdate` (comparing `resetKeys` via `Object.is`), and a `role="alert"` reset fallback.

```ts
const CHUNK_RELOAD_KEY = 'app:chunk-reload-at';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  if (typeof Event !== 'undefined' && error instanceof Event && error.type === 'vite:preloadError') {
    return true;
  }
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    error.name === 'ChunkLoadError' ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk')
  );
}

export function reloadOnceOnChunkError(
  error: unknown,
  storageKey = CHUNK_RELOAD_KEY,
  cooldownMs = CHUNK_RELOAD_COOLDOWN_MS,
): boolean {
  if (!isChunkLoadError(error)) return false;
  try {
    const now = Date.now();
    const lastAttempt = Number(window.sessionStorage.getItem(storageKey));
    if (Number.isFinite(lastAttempt) && lastAttempt > 0 && now - lastAttempt < cooldownMs) {
      return false;
    }
    window.sessionStorage.setItem(storageKey, String(now));
    window.location.reload();
    return true;
  } catch {
    return false; // Storage blocked: avoid reload loops and show manual reload UI.
  }
}

// Wire once in app bootstrap; preventDefault only when reloading so ErrorBoundary catches repeat failures.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceOnChunkError(event)) event.preventDefault();
});
```

## Verification and references

- Exercise error and recovery paths in Vitest + Testing Library + MSW and Playwright (`role="alert"`, preserved user input/stale data, and production-preview stale-chunk fallback).
- Docs: [React Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary), [MDN Error cause](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause), [MDN AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).
