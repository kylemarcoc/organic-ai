---
trigger: model_decision
description: "Zod guardrails: apply when planning or validating untrusted or external data (API responses, form inputs, URL search params, env vars, storage) with Zod schemas and z.infer."
---

# Zod Guardrails

## Scope and ownership

Zod owns **runtime schema validation, boundary parsing, and schema-derived TypeScript types** across untrusted or external inputs: API responses, form inputs, URL search params ([Routing & URL State](../frontend/engineering/routing-and-url-state.md)), `localStorage` data, and public runtime environment config. Keep schemas pure—never import React hooks, stores, or network clients inside schema modules.

## Guardrails

### Do

- **Parse at every untrusted boundary** (`safeParse` or boundary `parse`) instead of trusting external JSON with `as` type assertions.
- **Derive TypeScript types from schemas** with `z.infer<typeof Schema>` (and `z.input` / `z.output` when transforms change types) so runtime checks and static types cannot drift.
- **Place schemas in their owning boundary:** form validation schemas in `features/<feature>/schemas/` (or slice `model/`), and API response schemas in `api/schemas/` or `features/<feature>/schemas/`. When a tiny standalone module co-locates its schema and client, keep the schema definition itself free of side effects.
- **Handle parse failures explicitly** by rejecting malformed API responses with typed boundary errors (`AppError`) rather than masking failures ([Error Handling](../frontend/engineering/error-handling.md#dont)).
- **Validate public client env vars and browser storage at boundaries:** parse only the public client env vars the app actually uses (`import.meta.env` / `VITE_*`) once in a single startup module (`src/shared/config/env.ts`, composing release fields from [Release & Deployment](../frontend/engineering/release-and-deployment.md#do) when deployed) so missing public config fails fast (never declare server secrets in client schemas), and parse `localStorage`/`sessionStorage` via `safeParse` wrapped in `try/catch` to handle `DOMException` (quota exceeded or restricted storage) safely.
- **Use precise schema combinators, bounds, and safe coercions:** bound untrusted strings and arrays with `.max()` to prevent oversized payloads, prefer `z.discriminatedUnion` over `z.union` for tagged variants, and use `z.strictObject(...)` when unknown keys must be rejected. Guard empty/whitespace strings (`""`, `" "`) before `z.coerce.number()` (which coerces both to `0`). Use `z.stringbool()` for permissive env/query booleans (`'1'`, `'yes'`, `'on'`, `'true'`/`'false'`) instead of `z.coerce.boolean()` (which coerces `"false"` to `true`), or `z.enum(['true', 'false']).transform(...)` when only `'true' | 'false'` should be valid.
- **Use Zod v4+ top-level formats and helpers** (`z.email()`, `z.url()`, `z.treeifyError()`, `z.stringbool()`, `z.ZodType`) matching the repository's lockfile.

### Don't

- **Never use deprecated Zod v3 APIs** (`z.string().email()`, `z.string().url()`, `.strict()`, `.passthrough()`, `error.flatten()`, `z.ZodSchema`) in Zod v4+ codebases.
- **Never use `z.coerce.boolean()` on string env vars or URL params.**
- **Never use `z.looseObject(...)` or `z.any()` lazily** on security-sensitive inputs or redirects—keep fields explicit.
- **Never duplicate separate `interface Foo` and `const fooSchema`** for the same contract.
- **Never rely on client-side Zod validation alone for security or authorization**—server validation and authorization remain authoritative ([Security](../frontend/engineering/security.md#do)).

## Minimal patterns

### Pure contract schemas, `z.infer`, and `safeParse` boundary helper

```ts
import { z } from 'zod';
import { AppError } from '../errors/appError';

export const profileResponseSchema = z.object({
  id: z.string().min(1).max(128),
  displayName: z.string().trim().min(2).max(80),
  email: z.email(),
  marketingOptIn: z.boolean(),
});

export type Profile = z.infer<typeof profileResponseSchema>;

export const profileFormSchema = profileResponseSchema.pick({
  displayName: true,
  marketingOptIn: true,
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function parseProfileResponse(payload: unknown): Profile {
  const parsed = profileResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError('VALIDATION', 'Unable to load profile data.', { cause: parsed.error });
  }
  return parsed.data;
}
```

### Startup public env and safe `localStorage` parsing

```ts
import { z } from 'zod';

const publicEnvSchema = z.object({
  // Include only vars the app requires; omit when no backend API is configured.
  VITE_API_BASE_URL: z.url(),
});

export function parsePublicEnv(rawEnv: unknown) {
  const result = publicEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    throw new Error('Missing or invalid public client environment configuration', {
      cause: result.error,
    });
  }
  return result.data;
}

export function readValidatedStorage<T>(
  storage: Pick<Storage, 'getItem'>,
  key: string,
  schema: z.ZodType<T>,
): T | null {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const parsedJson: unknown = JSON.parse(raw);
    const result = schema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch (error) {
    if (error instanceof DOMException || error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}

export function writeValidatedStorage<T>(
  storage: Pick<Storage, 'setItem'>,
  key: string,
  value: T,
  schema: z.ZodType<T>,
): boolean {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return false;
  try {
    storage.setItem(key, JSON.stringify(parsed.data));
    return true;
  } catch (error) {
    if (error instanceof DOMException) return false;
    throw error;
  }
}
```

## Verification and references

- Unit-test schema boundaries with valid inputs, edge lengths/formats, malformed API payloads, and unexpected types (`null`, missing required fields).
- Verify form validation integration with [React Hook Form](../frontend/libraries/react-hook-form.md) and API response parsing ([Axios](axios.md) when used, or fetch).
- Sibling references: [Error Handling](../frontend/engineering/error-handling.md), [TypeScript](typescript.md), [Security](../frontend/engineering/security.md), [Routing & URL State](../frontend/engineering/routing-and-url-state.md), [RTK Query](../frontend/libraries/rtk-query.md).
- Maintainer docs: [Zod documentation](https://zod.dev/), [Zod releases](https://github.com/colinhacks/zod/releases).
