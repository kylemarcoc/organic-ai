---
trigger: model_decision
description: "Payments and billing guardrails: server-authoritative checkout, PCI-scoped capture, idempotency, webhooks, minor-unit money, and ad slots."
---

# React Payments and Billing Guardrails

## Scope and ownership

Optional foundation guardrail (excluded by default in `.agents/rules.json`; enable when monetizing) owning server-authoritative pricing/entitlements, PCI-scoped capture, idempotent checkout, webhook-backed fulfillment, subscription states, minor-unit money, and ad-slot containment.

Adjacent: [Security](../frontend/engineering/security.md), [Error Handling](../frontend/engineering/error-handling.md), [TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md), [Internationalization (i18n)](../frontend/design/i18n.md), [Performance](../frontend/engineering/performance.md), [Zod](../shared/zod.md).

## Guardrails

### Do

- **Keep pricing, discounts, taxes, and entitlements server-authoritative:** send product/price IDs, quantities, and coupon codes; compute totals server-side; treat client paywalls/badges as UX-only and enforce entitlements server-side ([Security](../frontend/engineering/security.md)).
- **Use PCI-scoped hosted checkout or provider iframes:** capture payments via Stripe Checkout/Elements, Paddle, or Braintree so PAN, CVV, and bank details never enter React state, DOM inputs, logs, or telemetry.
- **Guard charges with idempotency keys:** keep one stable key per checkout intent (rotate only on a new intent or terminal failure) and disable submit while pending ([TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md)).
- **Confirm fulfillment from webhook-backed server state:** use return URLs (`?checkout=success`) solely to refetch/poll server entitlements updated by signature-verified, idempotent webhooks without granting premature access.
- **Handle full subscription lifecycles:** support `trialing`, `active`, `past_due`, `unpaid`, `canceled`, and `incomplete` states with recovery actions (update card, retry invoice, billing portal) plus clear renewal cadence, recurring totals, and cancellation controls.
- **Use integer minor units + ISO 4217 currency:** store amounts as integer minor units + ISO 4217 currency (or server-formatted strings) and format via `Intl.NumberFormat` ([Internationalization (i18n)](../frontend/design/i18n.md)).
- **Contain ad slots:** reserve explicit container sizes (`min-h-*` / `aspect-*`, [Performance](../frontend/engineering/performance.md)), sandbox ad iframes ([Security](../frontend/engineering/security.md)), and degrade cleanly when blocked.

### Don't

- **Never collect, store, log, or transmit raw card numbers or CVVs** in React state, form drafts, query caches, or telemetry.
- **Never unlock entitlements from a redirect param** (`?checkout=success`) or client callback ([Security](../frontend/engineering/security.md)).
- **Never fire unguarded checkout/charge mutations without an idempotency key** or stack automatic retries on non-idempotent payment endpoints ([TanStack Query](../frontend/libraries/tanstack-query.md), [Error Handling](../frontend/engineering/error-handling.md)).
- **Never compute money with IEEE-754 floats** (`0.1 + 0.2`) or omit the ISO 4217 currency code.
- **Never hide recurring billing terms, trap cancellation flows, or render unsized/unsandboxed ad embeds.**

## Minimal patterns

### Minor-unit money & idempotent checkout intent

```ts
import { z } from 'zod';
import { AppError } from '../errors/appError';

export const moneySchema = z.object({ amountMinor: z.number().int().nonnegative(), currency: z.string().regex(/^[A-Z]{3}$/) });
export const checkoutIntentSchema = z.object({
  priceId: z.string().min(1),
  quantity: z.number().int().min(1).max(100),
  couponCode: z.string().trim().min(1).max(64).optional(),
});

const ALLOWED_CHECKOUT_ORIGINS = new Set(['https://checkout.stripe.com']);

export async function createCheckoutSession(
  intent: z.infer<typeof checkoutIntentSchema>,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<{ checkoutUrl: string }> {
  const res = await fetch('/api/billing/checkout-sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(checkoutIntentSchema.parse(intent)),
    signal,
  });
  if (!res.ok) throw new AppError('UNKNOWN', 'Unable to start checkout. Please try again.');
  const { checkoutUrl } = z.object({ checkoutUrl: z.url({ protocol: /^https$/ }) }).parse(await res.json());
  if (!ALLOWED_CHECKOUT_ORIGINS.has(new URL(checkoutUrl).origin)) {
    throw new AppError('VALIDATION', 'Unexpected checkout redirect destination.');
  }
  return { checkoutUrl };
}
```

### Session-scoped webhook entitlement polling after checkout return

```ts
import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { AppError } from '../errors/appError';

const entitlementSchema = z.object({
  plan: z.enum(['free', 'pro', 'team']),
  status: z.enum(['active', 'trialing', 'past_due', 'unpaid', 'canceled', 'incomplete']),
  currentPeriodEnd: z.iso.datetime().nullable(),
});

const MAX_POLL_MS = 30_000;
const SETTLED = new Set(['active', 'trialing', 'past_due', 'unpaid', 'canceled']);

export function useCheckoutConfirmation(sessionId: string | null) {
  const startedAtRef = useRef<number | null>(null);
  useEffect(() => {
    startedAtRef.current = sessionId ? Date.now() : null;
  }, [sessionId]);

  return useQuery({
    queryKey: ['billing', 'entitlement', sessionId],
    enabled: Boolean(sessionId),
    queryFn: async ({ signal }) => {
      const res = await fetch('/api/billing/entitlement', { signal });
      if (!res.ok) throw new AppError('UNKNOWN', 'Unable to verify subscription status.');
      return entitlementSchema.parse(await res.json());
    },
    refetchInterval: (query) => {
      if (!sessionId) return false;
      const status = query.state.data?.status;
      if (status && SETTLED.has(status)) return false;
      return Date.now() - (startedAtRef.current ?? Date.now()) >= MAX_POLL_MS ? false : 2000;
    },
  });
}
```

## Verification and references

- Test sandbox checkout across success, declined card, 3DS/SCA, duplicate-click idempotency, delayed webhooks, `past_due` recovery, and cancellation.
- Verify requests never send client-computed prices or raw PAN/CVV, and server endpoints reject unentitled calls when client paywalls are bypassed.
- Docs: [Stripe Webhooks & Fulfillment](https://docs.stripe.com/webhooks), [Stripe Idempotent Requests](https://docs.stripe.com/api/idempotent_requests), [MDN Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat).
