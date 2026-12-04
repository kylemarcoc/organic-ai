---
trigger: model_decision
description: "Payments and billing guardrails: apply when planning or implementing checkout flows, subscriptions, entitlements, pricing display, billing portals, webhooks, or ad-slot integration."
---

# React Payments and Billing Guardrails

## Scope and ownership

Payments and billing is an **optional foundation guardrail** (excluded by default in `.agents/rules.json`; remove from `exclude` when a repository implements monetization) that owns **monetization and billing boundaries**: server-authoritative pricing, taxes, discounts, and entitlements; PCI-scoped hosted/tokenized payment capture; idempotency and double-charge protection; asynchronous webhook-backed fulfillment and subscription lifecycle handling; integer minor-unit money representation; transparent billing UX; and ad-slot safety when ad-supported.

Non-overlapping rules live in sibling docs: [Security](../frontend/engineering/security.md) owns authn/authz enforcement, secret/PII protection, CSP, and `iframe` sandboxing; [Internationalization (i18n)](../frontend/design/i18n.md) owns `Intl.NumberFormat` currency formatting and locale pinning; [TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md), and [Error Handling](../frontend/engineering/error-handling.md) own non-idempotent mutation retry restraint and error normalization; [Performance](../frontend/engineering/performance.md) owns CLS dimension reservation and deferred third-party script loading; [UI Craft](../frontend/design/ui-craft.md) owns honest product copy and complete loading/error states; and [Zod](../shared/zod.md) owns boundary schema validation.

## Guardrails

### Do

- **Keep pricing, discounts, taxes, and entitlements strictly server-authoritative:** send canonical product/price IDs, quantities, and coupon codes to the backend; compute final totals server-side; and treat client paywalls, plan badges, or feature gates as UX-only—always enforce entitlement checks on server endpoints and actions ([Security](../frontend/engineering/security.md)).
- **Isolate payment capture inside PCI-scoped hosted flows or provider-hosted iframes:** use hosted checkout pages or provider SDK tokenized elements (such as Stripe Checkout/Elements, Paddle, or Braintree Drop-in) so raw card numbers (PAN), CVV, and bank credentials never touch React state, DOM inputs, logs, or telemetry.
- **Protect every charge and checkout mutation with an explicit idempotency key:** generate a stable key per user checkout intent (rotated only after a distinct new intent or terminal failure), disable submit while pending, and keep billing mutations unretried unless idempotency is guaranteed ([TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md), [Error Handling](../frontend/engineering/error-handling.md)).
- **Verify fulfillment asynchronously from webhook-backed server state:** treat checkout return URLs (`?checkout=success`) as a UI cue to refetch or poll server-confirmed entitlement status (updated by signature-verified, idempotent server webhooks), handling pending/processing confirmations gracefully without granting premature access.
- **Model the full subscription and billing lifecycle:** handle `trialing`, `active`, `past_due`, `unpaid`, `canceled`, and `incomplete` states explicitly in the UI with actionable recovery paths (update payment method, retry invoice, or open the provider's billing portal), and present renewal cadence, total recurring price, and cancellation controls clearly.
- **Represent money as integer minor units plus an explicit ISO 4217 currency code** (or server-formatted strings) across API contracts and client state—never IEEE-754 floating-point arithmetic (`0.1 + 0.2`)—and format display values via `Intl.NumberFormat` ([Internationalization (i18n)](../frontend/design/i18n.md)).
- **Contain ad slots when a product is ad-supported:** reserve explicit container dimensions (`min-h-*` / `aspect-*`) to prevent layout shifts ([Performance](../frontend/engineering/performance.md)), sandbox third-party ad iframes ([Security](../frontend/engineering/security.md)), and degrade cleanly when ad scripts are blocked or fail to load.

### Don't

- **Never trust client-computed totals, discounts, tax rates, or client-only paywall checks** as billing or authorization truth.
- **Never collect, store, log, or transmit raw card numbers or CVVs** in React state, form drafts, query caches, or error telemetry.
- **Never fire unguarded checkout/charge mutations without an idempotency key** or stack automatic retries on non-idempotent payment endpoints.
- **Never unlock paid entitlements solely from a client redirect query param** (`?checkout=success`) or unverified client callback.
- **Never use JavaScript floating-point math for monetary totals, discounts, or taxes**, or omit the ISO 4217 currency code alongside an amount.
- **Never hide recurring billing terms or trap users in inaccessible cancellation flows**, and never render unsized or unsandboxed third-party ad embeds that break layout or UX when blocked.

## Minimal patterns

### Minor-unit money & idempotent checkout intent (Zod + server-authoritative IDs)

```ts
import { z } from 'zod';

export const moneySchema = z.object({
  // Integer minor units (e.g., 1999 = $19.99 USD; 500 = ¥500 JPY).
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().regex(/^[A-Z]{3}$/),
});

export type Money = z.infer<typeof moneySchema>;

export const checkoutIntentSchema = z.object({
  priceId: z.string().min(1),
  quantity: z.number().int().min(1).max(100),
  couponCode: z.string().trim().min(1).max(64).optional(),
});

export type CheckoutIntent = z.infer<typeof checkoutIntentSchema>;

export async function createCheckoutSession(
  intent: CheckoutIntent,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<{ checkoutUrl: string }> {
  const payload = checkoutIntentSchema.parse(intent);
  const response = await fetch('/api/billing/checkout-sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error('Unable to start checkout. Please try again.');
  }
  // Restrict checkout redirects to HTTPS (and validate the provider origin allowlist before redirecting).
  return z.object({ checkoutUrl: z.url({ protocol: /^https$/ }) }).parse(await response.json());
}
```

### Webhook-backed entitlement confirmation after checkout return

```ts
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

const entitlementSchema = z.object({
  plan: z.enum(['free', 'pro', 'team']),
  status: z.enum(['active', 'trialing', 'past_due', 'unpaid', 'canceled', 'incomplete']),
  currentPeriodEnd: z.iso.datetime().nullable(),
});

export type Entitlement = z.infer<typeof entitlementSchema>;

const MAX_POLL_ATTEMPTS = 15;
const SETTLED_STATUSES = new Set<Entitlement['status']>([
  'active',
  'trialing',
  'past_due',
  'unpaid',
  'canceled',
]);

// `?checkout=success` only triggers bounded server confirmation; it never grants access by itself.
export function useCheckoutConfirmation(awaitingWebhook: boolean) {
  return useQuery({
    queryKey: ['billing', 'entitlement'],
    queryFn: async ({ signal }): Promise<Entitlement> => {
      const res = await fetch('/api/billing/entitlement', { signal });
      if (!res.ok) throw new Error('Unable to verify subscription status.');
      return entitlementSchema.parse(await res.json());
    },
    refetchInterval: (query) => {
      if (!awaitingWebhook) return false;
      const attempts = query.state.dataUpdateCount + query.state.errorUpdateCount;
      if (attempts >= MAX_POLL_ATTEMPTS) return false;
      const status = query.state.data?.status;
      return status && SETTLED_STATUSES.has(status) ? false : 2000;
    },
  });
}
```

## Verification and references

- Test checkout flows in provider sandbox/test mode across success, declined card, 3DS/SCA challenge, duplicate-click idempotency, delayed webhook arrival, `past_due` recovery, and cancellation paths.
- Verify network payloads never send client-computed prices or raw card data, and confirm server endpoints reject unentitled requests even when client paywall UI is bypassed.
- Sibling references: [Security](../frontend/engineering/security.md), [Internationalization (i18n)](../frontend/design/i18n.md), [Error Handling](../frontend/engineering/error-handling.md), [Performance](../frontend/engineering/performance.md), [UI Craft](../frontend/design/ui-craft.md), [TanStack Query](../frontend/libraries/tanstack-query.md), [RTK Query](../frontend/libraries/rtk-query.md), [Zod](../shared/zod.md).
