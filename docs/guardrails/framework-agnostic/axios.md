# Axios Guardrails

## Scope and ownership

Axios owns **HTTP transport execution, shared client defaults (base URL, timeout, headers/CSRF), request cancellation (`AbortSignal`), and HTTP-to-domain error normalization**. Caching, retries, and stale-while-revalidate belong to [TanStack Query](../react-libraries/tanstack-query.md); payload schema parsing belongs to [Zod](zod.md).

## Guardrails

### Do

- **Use one configured `axios.create(...)` client** at the API/infrastructure boundary (with explicit `timeout`, `baseURL`, and shared interceptors) rather than ad-hoc `axios.get()` calls inside components.
- **Accept and forward `signal?: AbortSignal`** on API functions so TanStack Query or route unmounts can cancel in-flight requests cleanly.
- **Handle cancellation explicitly** via `axios.isCancel(error)` so cancelled reads do not trigger false error banners or telemetry noise.
- **Normalize `AxiosError` into a consistent, sanitized app error type** at the transport boundary (preserving HTTP status, machine code, and `{ cause }`; surface server `message` strings only on safe `4xx` responses and use a generic fallback on `5xx` per [Error Handling](../foundations/error-handling.md)).
- **Keep retry ownership in one place.** If TanStack Query owns retries, do not add a blind Axios retry interceptor underneath; verify idempotency before retrying non-GET requests. When implementing a `401` token-refresh interceptor, deduplicate concurrent refreshes with one single-flight Promise, guard retried requests against infinite loops, and trigger sign-out/cache clear if refresh fails.
- **Validate untrusted API payloads with [Zod](zod.md)** before returning data to UI or query caches.
- **Respect auth and security boundaries:** enforce CSRF protections on cookie-authenticated writes, never pass untrusted absolute URLs into a credentialed Axios instance (`withCredentials` / auth headers still attach when an absolute URL overrides `baseURL`), and never log `Authorization` headers, cookies, or PII in interceptors or error reports ([React Web Security](../../../.agents/skills/react-web-security/SKILL.md)).

### Don't

- **Never swallow HTTP errors or mask them with `[]`/mock fallbacks**—only explicit cancellations (`axios.isCancel`) may bypass error UI ([Error Handling](../foundations/error-handling.md)).
- **Never use deprecated `HttpStatusCode` aliases** (`PayloadTooLarge`, `UnprocessableEntity`)—prefer `ContentTooLarge` and `UnprocessableContent` when referencing Axios status enums.
- **Never call `axios` directly inside React components or `useEffect`** when the feature uses API modules + TanStack Query.
- **Never expose raw `AxiosError` stack/header objects directly in UI error state** or error telemetry without sanitization.
- **Never omit timeouts** on client requests.

## Minimal patterns

### Configured client, `AbortSignal`, cancellation guard, and boundary parsing

```ts
import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { parseProfileResponse, type Profile, type ProfileFormValues } from '../schemas/profileSchema';

export class HttpClientError extends Error {
  readonly status: number | undefined;
  readonly code: string;

  constructor(message: string, status?: number, code = 'HTTP_ERROR', options?: ErrorOptions) {
    super(message, options);
    this.name = 'HttpClientError';
    this.status = status;
    this.code = code;
  }
}

export const httpClient = axios.create({
  baseURL: '/api',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

export function normalizeHttpError(error: unknown): never {
  if (axios.isCancel(error) || (error instanceof Error && error.name === 'AbortError')) {
    throw error;
  }
  if (error instanceof HttpClientError) {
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
    throw new HttpClientError(message, status, error.code ?? 'HTTP_ERROR', { cause: error });
  }
  throw new HttpClientError('Request failed. Please try again.', undefined, 'UNEXPECTED_ERROR', {
    cause: error,
  });
}

export async function fetchProfile(
  userId: string,
  config?: Pick<AxiosRequestConfig, 'signal'>,
): Promise<Profile> {
  try {
    const response = await httpClient.get<unknown>(`/users/${encodeURIComponent(userId)}`, {
      signal: config?.signal,
    });
    return parseProfileResponse(response.data);
  } catch (error) {
    return normalizeHttpError(error);
  }
}

export async function updateProfile(
  userId: string,
  input: ProfileFormValues,
): Promise<Profile> {
  try {
    const response = await httpClient.patch<unknown>(
      `/users/${encodeURIComponent(userId)}`,
      input,
    );
    return parseProfileResponse(response.data);
  } catch (error) {
    return normalizeHttpError(error);
  }
}
```

## Verification and references

- Unit-test `normalizeHttpError`, `AbortSignal` cancellation (`axios.isCancel`), and malformed response rejection with mocked Axios adapters or MSW/test handlers.
- Verify cancelled requests during fast filter/route changes do not flash UI errors.
- Skill and sibling references: [Error Handling](../foundations/error-handling.md), [State, requests, and forms](../../../.agents/skills/react-web-engineering/references/state-requests-and-forms.md#tanstack-query-and-axios), [React Web Security](../../../.agents/skills/react-web-security/SKILL.md).
- Maintainer docs: [Axios cancellation](https://axios-http.com/docs/cancellation), [Axios error handling](https://axios-http.com/docs/handling_errors), [Axios documentation](https://axios-http.com/).
