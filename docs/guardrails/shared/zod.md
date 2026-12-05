---
trigger: model_decision
description: "Zod guardrails: validate untrusted API payloads, forms, URL params, env vars, and storage with Zod schemas and z.infer."
---

# Zod Guardrails

## Scope and ownership

Zod owns runtime boundary validation, schema-derived types (`z.infer`, `z.input`, `z.output`), and safe parsing across API payloads, forms, URL params, browser storage, and public client env vars.

Adjacent: [TypeScript](typescript.md), [Error Handling](../frontend/engineering/error-handling.md), [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [Security](../frontend/engineering/security.md), [Release & Deployment](../frontend/engineering/release-and-deployment.md).

## Guardrails

### Do

- **Parse every untrusted boundary and derive types:** use `safeParse`/`parse` instead of `as` casts and derive static types with `z.infer<typeof Schema>` (`z.input`/`z.output` across transforms).
- **Keep schema modules pure and boundary-placed:** put schemas in `features/<feature>/schemas/` (or `model/`) and `api/schemas/` without importing React hooks, stores, or HTTP clients; place `AppError` mapping in a boundary parser helper, decoupled from React/stores/HTTP.
- **Reject malformed API payloads explicitly:** throw `AppError` on parse failure rather than masking invalid data as empty defaults ([Error Handling](../frontend/engineering/error-handling.md#do)).
- **Validate public env and browser storage safely:** parse required `import.meta.env` / `VITE_*` vars once in `src/shared/config/env.ts` (compose release fields per [Release & Deployment](../frontend/engineering/release-and-deployment.md#do); no server secrets), and wrap `localStorage`/`sessionStorage` `safeParse` calls in `try/catch` for `DOMException` and `SyntaxError`.
- **Use bounded combinators, safe coercions, and Zod v4+ APIs:** cap strings/arrays with `.max()`, prefer `z.discriminatedUnion` and `z.strictObject(...)`, guard `""`/`" "` before `z.coerce.number()` (coerces both to `0`), use `z.stringbool()` for permissive boolean flags (or `z.enum(['true', 'false']).transform(...)` when strict `true`/`false` is required), and use Zod v4+ top-level APIs (`z.email()`, `z.url()`, `z.treeifyError()`, `z.ZodType`) matching the lockfile.

### Don't

- **Never use deprecated Zod v3 APIs** (`z.string().email()`, `z.string().url()`, `.strict()`, `.passthrough()`, `error.flatten()`, `z.ZodSchema`) in Zod v4+ codebases.
- **Never use `z.coerce.boolean()` on string env vars or URL params** (coerces `"false"` to `true`).
- **Never use `z.looseObject(...)` or `z.any()` lazily** on security-sensitive inputs or redirects.
- **Never duplicate `interface Foo` alongside `fooSchema`** or treat client validation as security/authorization ([Security](../frontend/engineering/security.md#do)).

## Minimal patterns

### Pure schema, `z.infer`, and `AppError` boundary parser

```ts
import { z } from 'zod';
import { AppError } from '../errors/appError';

export const profileSchema = z.object({
  id: z.string().min(1).max(128),
  displayName: z.string().trim().min(2).max(80),
  email: z.email(),
  marketingOptIn: z.boolean(),
});

export type Profile = z.infer<typeof profileSchema>;

export function parseProfileResponse(payload: unknown): Profile {
  const res = profileSchema.safeParse(payload);
  if (!res.success) throw new AppError('VALIDATION', 'Unable to load profile.', { cause: res.error });
  return res.data;
}
```

### Startup public env and safe `localStorage` parsing

```ts
import { z } from 'zod';

const publicEnvSchema = z.object({ VITE_API_BASE_URL: z.url() });

export function parsePublicEnv(rawEnv: unknown) {
  const res = publicEnvSchema.safeParse(rawEnv);
  if (!res.success) throw new Error('Invalid public client env configuration', { cause: res.error });
  return res.data;
}

export function readValidatedStorage<T>(storage: Pick<Storage, 'getItem'>, key: string, schema: z.ZodType<T>): T | null {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const res = schema.safeParse(JSON.parse(raw) as unknown);
    return res.success ? res.data : null;
  } catch (error) {
    if (error instanceof DOMException || error instanceof SyntaxError) return null;
    throw error;
  }
}
```

## Verification and references

- Unit-test schema boundaries across valid inputs, `.max()` bounds, malformed API payloads (`null`/missing fields), and `DOMException`/`SyntaxError` storage failures.
- Verify form and API integration with [React Hook Form](../frontend/libraries/react-hook-form.md) and [Axios](axios.md) (or `fetch`).
- Docs: [Zod Documentation](https://zod.dev/), [Zod Releases](https://github.com/colinhacks/zod/releases).
