# Axios Guardrails

## Scope and ownership

Axios owns **HTTP transport execution, shared client defaults (base URL, timeout, headers/CSRF), request cancellation (`AbortSignal`), and HTTP-to-domain error normalization**. Caching, stale-while-revalidate, and default query retries belong to [TanStack Query](../react-libraries/tanstack-query.md) (or optional [RTK Query](../react-libraries/rtk-query.md); do not stack transport retries underneath); payload schema parsing belongs to [Zod](zod.md).

## Guardrails

### Do

- **Use one configured `axios.create(...)` client** at the API/infrastructure boundary (with explicit `timeout`, `baseURL`, and shared interceptors) rather than ad-hoc `axios.get()` calls inside components.
- **Accept and forward `signal?: AbortSignal`** on API functions so TanStack Query or route unmounts can cancel in-flight requests cleanly.
- **Handle cancellation explicitly** via `axios.isCancel(error)` per [Error Handling](../foundations/error-handling.md#do).
- **Normalize `AxiosError` into a consistent, sanitized app error type** at the transport boundary (`HttpClientError extends AppError`, rethrowing/handling `axios.isCancel(error)` separately and preserving HTTP status, `AppErrorCode`, and sanitized `{ cause }` without raw header objects; surface server `message` strings only on safe `4xx` responses and use a generic fallback on `5xx` per [Error Handling](../foundations/error-handling.md)).
- **Avoid stacking retries and guard `401` refresh loops** per [Error Handling](../foundations/error-handling.md#dont): verify idempotency before retrying non-GET requests at the transport layer, and when implementing a `401` token-refresh interceptor, deduplicate concurrent refreshes with one single-flight Promise, skip `/refresh` and mark retried configs (e.g., `_retry = true`), and trigger sign-out/cache clear if refresh fails.
- **Validate untrusted API payloads with [Zod](zod.md)** before returning data to UI or query caches.
- **Respect auth and security boundaries:** enforce CSRF protections on cookie-authenticated writes, never pass untrusted absolute URLs into a credentialed Axios instance (`withCredentials` / auth headers still attach when an absolute URL overrides `baseURL`), and never log `Authorization` headers, cookies, or PII in interceptors or error reports ([Security](../foundations/security.md), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).

### Don't

- **Never swallow HTTP errors or mask failed requests** ([Error Handling](../foundations/error-handling.md#dont))—only explicit cancellations (`axios.isCancel`) may bypass error UI.
- **Never use deprecated `HttpStatusCode` aliases** (`PayloadTooLarge`, `UnprocessableEntity`)—prefer `ContentTooLarge` and `UnprocessableContent` when referencing Axios status enums.
- **Never call `axios` directly inside React components or `useEffect`** when the feature uses API modules with TanStack Query or optional RTK Query.
- **Never pass unnormalized `AxiosError` instances or raw header objects** into UI error state or telemetry ([Error Handling](../foundations/error-handling.md#dont)).
- **Never omit timeouts** on client requests.

## Minimal patterns

### Configured client, `AbortSignal`, cancellation guard, and boundary parsing

```ts
import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { AppError, type AppErrorCode } from '../errors/appError';
import { parseProfileResponse, type Profile, type ProfileFormValues } from '../schemas/profileSchema';

export class HttpClientError extends AppError {
  readonly status: number | undefined;

  constructor(code: AppErrorCode, message: string, status?: number, options?: ErrorOptions) {
    super(code, message, options);
    this.name = 'HttpClientError';
    this.status = status;
  }
}

function toAppErrorCode(status?: number): AppErrorCode {
  if (status === undefined) return 'NETWORK';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400 || status === 422) return 'VALIDATION';
  return 'UNKNOWN';
}

// Omit a global Content-Type header so Axios sets application/json for objects
// while preserving browser-generated multipart boundaries for FormData uploads.
export const httpClient = axios.create({
  baseURL: '/api',
  timeout: 10_000,
});

export function normalizeHttpError(error: unknown): never {
  if (axios.isCancel(error) || (error instanceof Error && error.name === 'AbortError')) {
    throw error;
  }
  if (error instanceof AppError) {
    throw error;
  }
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const raw: unknown = error.response?.data;
    const isSafeClientError = status !== undefined && status >= 400 && status < 500;
    const message =
      isSafeClientError &&
      typeof raw === 'object' &&
      raw !== null &&
      'message' in raw &&
      typeof raw.message === 'string' &&
      raw.message.trim().length > 0
        ? raw.message
        : 'Request failed. Please try again.';
    const sanitizedCause = {
      name: error.name,
      code: error.code,
      status,
      message: error.message,
    };
    throw new HttpClientError(toAppErrorCode(status), message, status, { cause: sanitizedCause });
  }
  throw new HttpClientError('UNKNOWN', 'Request failed. Please try again.', undefined, {
    cause: error,
  });
}

export async function fetchProfile(
  userId: string,
  config?: Pick<AxiosRequestConfig, 'signal'>,
): Promise<Profile> {
  let responseData: unknown;
  try {
    const response = await httpClient.get<unknown>(`/users/${encodeURIComponent(userId)}`, {
      signal: config?.signal,
    });
    responseData = response.data;
  } catch (error) {
    return normalizeHttpError(error);
  }
  return parseProfileResponse(responseData);
}

export async function updateProfile(
  userId: string,
  input: ProfileFormValues,
): Promise<Profile> {
  let responseData: unknown;
  try {
    const response = await httpClient.patch<unknown>(
      `/users/${encodeURIComponent(userId)}`,
      input,
    );
    responseData = response.data;
  } catch (error) {
    return normalizeHttpError(error);
  }
  return parseProfileResponse(responseData);
}
```

## Verification and references

- Unit-test `normalizeHttpError`, `AbortSignal` cancellation (`axios.isCancel`), and malformed response rejection with mocked Axios adapters or MSW/test handlers.
- Verify cancelled requests during fast filter/route changes do not flash UI errors.
- Skill and sibling references: [Error Handling](../foundations/error-handling.md), [Security](../foundations/security.md), [Zod](zod.md), [TanStack Query](../react-libraries/tanstack-query.md), [RTK Query](../react-libraries/rtk-query.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md).
- Maintainer docs: [Axios cancellation](https://axios-http.com/docs/cancellation), [Axios error handling](https://axios-http.com/docs/handling_errors), [Axios documentation](https://axios-http.com/).
