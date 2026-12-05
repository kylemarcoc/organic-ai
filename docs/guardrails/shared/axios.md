---
trigger: model_decision
description: "Axios guardrails: shared axios.create clients, timeouts, AbortSignal cancellation, and HTTP-to-AppError normalization."
---

# Axios Guardrails

## Scope and ownership

Axios owns HTTP transport execution, shared `axios.create(...)` defaults (base URL, timeout, headers/CSRF), `AbortSignal` cancellation, and `AxiosError`-to-`AppError` (`HttpClientError`) normalization.

Adjacent: [Error Handling](../frontend/engineering/error-handling.md), [Zod](zod.md), [Security](../frontend/engineering/security.md), [TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md).

## Guardrails

### Do

- **Use one configured `axios.create(...)` client:** configure `timeout`, `baseURL`, and interceptors at the API boundary; omit global `Content-Type` so `FormData` preserves multipart boundaries.
- **Forward `signal?: AbortSignal` and rethrow cancellations:** pass `signal` through API functions and rethrow `axios.isCancel(error)` and `(error instanceof DOMException || error instanceof Error) && (error.name === 'AbortError' || error.name === 'CanceledError')` ([Error Handling](../frontend/engineering/error-handling.md#do)).
- **Normalize `AxiosError` to `HttpClientError` (`extends AppError`):** keep `status`, `AppErrorCode`, and sanitized `{ cause }` (no raw headers); pass through only allowlisted, length-bounded user-safe messages on `4xx` (never arbitrary `raw.message`) and use a generic fallback on `5xx`/unknown ([Error Handling](../frontend/engineering/error-handling.md)).
- **Guard retries and `401` refreshes:** verify idempotency before retrying non-GET requests ([Error Handling](../frontend/engineering/error-handling.md#dont)); deduplicate concurrent `401` refreshes with one single-flight Promise, skip `/refresh`, mark `_retry = true`, and clear session/cache on failure.
- **Validate payloads and protect auth:** parse responses via [Zod](zod.md), enforce CSRF on cookie writes, never pass untrusted absolute URLs to credentialed clients (`withCredentials`/auth headers attach), and never log `Authorization`, cookies, or PII ([Security](../frontend/engineering/security.md)).

### Don't

- **Never use deprecated `HttpStatusCode` aliases** (`PayloadTooLarge`, `UnprocessableEntity`)—use `ContentTooLarge` and `UnprocessableContent`.
- **Never call `axios` directly inside React components or `useEffect`** when using API modules with TanStack/RTK Query.
- **Never swallow non-cancel HTTP errors** or pass unnormalized `AxiosError` objects or raw headers to UI state or telemetry ([Error Handling](../frontend/engineering/error-handling.md#dont)).

## Minimal patterns

### Configured client, `AbortSignal`, cancellation guard, and boundary parsing

```ts
import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { AppError, type AppErrorCode } from '../errors/appError';
import { parseProfileResponse, type Profile } from '../schemas/profileSchema';

const SAFE_4XX_CODES = new Set(['VALIDATION_ERROR', 'EMAIL_TAKEN']);

export class HttpClientError extends AppError {
  readonly status: number | undefined;
  constructor(code: AppErrorCode, message: string, status?: number, options?: ErrorOptions) {
    super(code, message, options);
    this.name = 'HttpClientError';
    this.status = status;
  }
}

export const httpClient = axios.create({ baseURL: '/api', timeout: 10_000 });

function getSafe4xxMessage(status: number | undefined, raw: unknown): string | undefined {
  if (status === undefined || status < 400 || status >= 500) return undefined;
  if (typeof raw !== 'object' || raw === null) return undefined;
  if (!('code' in raw) || typeof raw.code !== 'string' || !SAFE_4XX_CODES.has(raw.code)) return undefined;
  if (!('message' in raw) || typeof raw.message !== 'string') return undefined;
  const trimmed = raw.message.trim();
  return trimmed.length > 0 && raw.message.length <= 160 ? trimmed : undefined;
}

export function normalizeHttpError(error: unknown): never {
  if (
    axios.isCancel(error) ||
    ((error instanceof DOMException || error instanceof Error) &&
      (error.name === 'AbortError' || error.name === 'CanceledError'))
  ) throw error;
  if (error instanceof AppError) throw error;
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const code: AppErrorCode =
      status === undefined ? 'NETWORK' : status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : status === 400 || status === 422 ? 'VALIDATION' : 'UNKNOWN';
    const safeMessage = getSafe4xxMessage(status, error.response?.data);
    throw new HttpClientError(code, safeMessage ?? 'Request failed. Please try again.', status, {
      cause: { name: error.name, code: error.code, status, message: error.message },
    });
  }
  throw new HttpClientError('UNKNOWN', 'Request failed. Please try again.', undefined, { cause: error });
}

export async function fetchProfile(userId: string, config?: Pick<AxiosRequestConfig, 'signal'>): Promise<Profile> {
  try {
    const { data } = await httpClient.get<unknown>(`/users/${encodeURIComponent(userId)}`, { signal: config?.signal });
    return parseProfileResponse(data);
  } catch (error) {
    return normalizeHttpError(error);
  }
}
```

## Verification and references

- Unit-test `normalizeHttpError`, `AbortSignal` cancellation (`axios.isCancel`, `AbortError`, `CanceledError`), allowlisted `4xx` vs. `5xx` fallbacks, and malformed responses via mocked adapters or MSW.
- Verify rapid route/filter cancellations never flash UI error states.
- Docs: [Axios Cancellation](https://axios-http.com/docs/cancellation), [Axios Error Handling](https://axios-http.com/docs/handling_errors), [Axios Documentation](https://axios-http.com/).
