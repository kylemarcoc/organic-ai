---
trigger: model_decision
description: "Testing guardrails: apply when writing or fixing unit, component, or integration tests, Vitest config, MSW mocks, accessible locators, userEvent interactions, or flaky tests."
---

# React Testing Guardrails

## Scope and ownership

Testing owns preventive code-level defaults for React unit, component/integration, and browser end-to-end checks (**Vitest**, **React Testing Library**, `@testing-library/user-event`, **MSW**, and **Playwright**) while honoring the target repository's established runners, package manager, and test fixtures: test layer selection, accessible queries, realistic user interactions, network/I/O boundary mocking, per-test isolation, and anti-flakiness discipline.

Non-overlapping rules live in sibling docs: [Verify behavior](../../../RULES.md#verify-behavior) owns overall verification selection and the testing catalog; [Architecture](architecture.md) owns colocated `*.test.ts(x)` placement and naming; [Accessibility](accessibility.md) owns WCAG 2.2 AA rules and `@axe-core/playwright` scans; optional [Storybook](../framework-agnostic/storybook.md) owns component-workshop stories, `play` contracts, and `@storybook/addon-vitest` wiring; and [TanStack Query](../react-libraries/tanstack-query.md), [Zustand](../react-libraries/zustand.md), [Redux Toolkit](../react-libraries/redux-toolkit.md), and [RTK Query](../react-libraries/rtk-query.md) own library-specific store factories (`makeStore`/`createStore`) and logout cache resets.

## Guardrails

### Do

- **Test user-visible behavior at the narrowest reliable layer:** use unit tests for pure helpers, Zod schemas, and reducers; component/integration tests for loading, empty, error, and retry states; and Playwright end-to-end specs for critical journeys across router, auth, and persistence boundaries.
- **Query by accessible role, label, or visible text first:** prefer `getByRole`, `getByLabelText`, `findByRole`, and Playwright `getByRole` / `getByLabel` locators so tests verify accessible semantics alongside behavior; reserve `getByTestId` for elements without meaningful roles or labels.
- **Simulate real user interactions with `userEvent.setup()`:** `await` `user.click(...)`, `user.type(...)`, and `user.keyboard(...)` instead of low-level `fireEvent` so focus, key, and pointer sequences match real browser behavior.
- **Wait declaratively for async state transitions:** use `findBy*` queries or side-effect-free single-assertion `waitFor` blocks in Testing Library, and Playwright web-first retrying assertions (`await expect(locator).toBeVisible()`) instead of fixed delays.
- **Mock only at external I/O boundaries:** intercept HTTP calls with **MSW** (`server.listen({ onUnhandledRequest: 'error' })` in setup, `http.*` handlers, and `server.resetHandlers()` in `afterEach`) or stub third-party SDK boundaries so components, query caches, Axios clients, and Zod schemas execute real integration paths.
- **Isolate mutable state, caches, timers, and browser contexts per test:** create a fresh `QueryClient` (`retry: false`) and fresh store instance per render, use `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })` when combining Testing Library interactions with fake timers, restore fake timers (`vi.useRealTimers()`) and spies (`vi.restoreAllMocks()`) after each test, and isolate Playwright browser contexts, `storageState`, `localStorage`/`sessionStorage`, and worker data.
- **Configure an explicit DOM environment and accessible matchers:** run React component tests in Vitest with an explicit DOM environment (`jsdom`, `happy-dom`, or Vitest Browser Mode) and load `@testing-library/jest-dom/vitest` in `src/test/setup.ts` so DOM assertions (`toBeInTheDocument`, `toHaveTextContent`, `toHaveAccessibleName`) are registered consistently.
- **Diagnose flakes instead of masking them:** keep Playwright traces enabled on first retry (`trace: 'on-first-retry'`), assert observable UI readiness rather than network races, and inspect and fix root causes whenever a test fails intermittently.

### Don't

- **Never assert internal implementation details:** avoid testing private state, internal hook call counts, generated CSS class names, or brittle full-DOM snapshots.
- **Never use arbitrary sleeps or non-retrying checks:** forbid `setTimeout` delays, `page.waitForTimeout(...)`, or non-retrying boolean snapshots like `expect(await locator.isVisible()).toBe(true)`.
- **Never mock internal React hooks, child components, or your own [TanStack Query](../react-libraries/tanstack-query.md) / [RTK Query](../react-libraries/rtk-query.md) / [Redux Toolkit](../react-libraries/redux-toolkit.md) / [Zustand](../react-libraries/zustand.md) / [Zod](../framework-agnostic/zod.md) wrappers** when an HTTP or storage boundary mock can exercise the real integration.
- **Never share mutable `QueryClient` instances, module-level stores, MSW handler overrides, fake timers, or seeded records across tests**, or write tests that depend on execution order.
- **Never wrap Testing Library `render` or `userEvent` calls in redundant `act()`, run mutations/side effects inside `waitFor()`, or hide failures** via `.skip`, loosened assertions, or unconditional retry inflation.
- **Never rely on fragile DOM structure queries:** avoid `container.querySelector`, CSS class selectors, or long XPath expressions when accessible locators exist.

## Minimal patterns

### Isolated component integration test (Vitest + Testing Library + MSW)

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { server } from '@/test/msw-server';
import { InvoiceList } from './InvoiceList';

function renderWithQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <InvoiceList />
    </QueryClientProvider>,
  );
}

describe('InvoiceList', () => {
  afterEach(() => {
    server.resetHandlers();
  });

  it('shows an error alert on failure and recovers on retry', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/invoices', () => HttpResponse.json({ message: 'Unavailable' }, { status: 503 }), {
        once: true,
      }),
    );

    renderWithQueryClient();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load invoices/i);

    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByRole('heading', { name: /invoices/i })).toBeInTheDocument();
  });
});
```

### Flake-free Playwright E2E journey with role locators and reload verification

```ts
import { expect, test } from '@playwright/test';

test('creates an invoice and preserves it across reload', async ({ page }) => {
  await page.goto('/invoices');

  await page.getByRole('button', { name: 'New invoice' }).click();
  await page.getByLabel('Customer name').fill('Northwind Logistics');
  await page.getByRole('button', { name: 'Create invoice' }).click();

  await expect(page.getByRole('status')).toContainText('Invoice created');
  await expect(page.getByRole('cell', { name: 'Northwind Logistics' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('cell', { name: 'Northwind Logistics' })).toBeVisible();
});
```

## Verification and references

- Exercise targeted specs directly (`vitest run <file>`, `playwright test <spec>`), inspect Playwright traces on any retried failure, and follow [Verify behavior](../../../RULES.md#verify-behavior) for broader suite escalation and flake reporting.
- Sibling references: [Verify behavior](../../../RULES.md#verify-behavior), [Architecture](architecture.md), [Accessibility](accessibility.md), [Error Handling](error-handling.md), [Routing & URL State](routing-and-url-state.md), [Security](security.md), [Internationalization (i18n)](i18n.md), [React](../react-libraries/react.md), [TanStack Query](../react-libraries/tanstack-query.md), [RTK Query](../react-libraries/rtk-query.md), [Redux Toolkit](../react-libraries/redux-toolkit.md), [Zustand](../react-libraries/zustand.md), [React Hook Form](../react-libraries/react-hook-form.md), [Zod](../framework-agnostic/zod.md), [Storybook](../framework-agnostic/storybook.md).
- Maintainer docs: [Vitest](https://vitest.dev/guide/), [Testing Library Query Priority](https://testing-library.com/docs/queries/about/#priority), [Testing Library `user-event`](https://testing-library.com/docs/user-event/intro), [Mock Service Worker (MSW)](https://mswjs.io/docs/), [Playwright Best Practices](https://playwright.dev/docs/best-practices).
