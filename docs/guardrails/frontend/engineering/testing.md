---
trigger: model_decision
description: "Testing guardrails: test layer selection, accessible locators, userEvent interactions, MSW boundary mocking, per-test isolation, and flake prevention."
---

# React Testing Guardrails

## Scope and ownership

Testing owns preventive defaults for React unit, component/integration, and browser E2E checks (Vitest, React Testing Library, `userEvent`, MSW, Playwright) while honoring the repository's existing runners and fixtures: layer selection, accessible queries, boundary mocking, isolation, and anti-flakiness.

Adjacent: [Verify behavior](../../../../RULES.md#verify-behavior), [Architecture](architecture.md), [Accessibility](../design/accessibility.md), [TanStack Query](../libraries/tanstack-query.md), [Zustand](../libraries/zustand.md), [Zod](../../shared/zod.md).

## Guardrails

### Do

- **Test user-visible behavior at the narrowest reliable layer:** unit tests for pure helpers, Zod schemas, and reducers; component/integration tests for loading, empty, error, and retry states; Playwright E2E for critical router, auth, and persistence journeys.
- **Query by accessible role, label, or text first:** prefer `getByRole`, `getByLabelText`, `findByRole`, and Playwright `getByRole`/`getByLabel` so tests verify semantics alongside behavior; reserve `getByTestId` for elements without meaningful roles/labels.
- **Simulate real interactions with `userEvent.setup()` and wait declaratively:** `await` `user.click`/`type`/`keyboard` instead of `fireEvent`; wait via `findBy*`, side-effect-free single-assertion `waitFor`, or Playwright retrying assertions (`await expect(locator).toBeVisible()`).
- **Mock only at external I/O boundaries:** intercept HTTP with MSW (`server.listen({ onUnhandledRequest: 'error' })`, `server.resetHandlers()` in `afterEach`) or stub third-party SDKs so components, query caches, Axios, and Zod run end-to-end.
- **Isolate state, caches, timers, and browser contexts per test:** create a fresh `QueryClient` (`retry: false`) and store per render, pass `{ advanceTimers: vi.advanceTimersByTime }` to `userEvent.setup` with fake timers, restore `vi.useRealTimers()` and `vi.restoreAllMocks()`, and isolate Playwright contexts, `storageState`, and worker data.
- **Configure an explicit DOM environment and accessible matchers:** run component tests in Vitest with `jsdom`, `happy-dom`, or Browser Mode and load `@testing-library/jest-dom/vitest` in `src/test/setup.ts`.
- **Diagnose flakes at the root cause:** enable Playwright `trace: 'on-first-retry'` and assert observable UI readiness rather than network races.

### Don't

- **Never assert internal implementation details** (private state, hook call counts, generated CSS classes, brittle full-DOM snapshots) or query via `container.querySelector`, CSS selectors, or XPath.
- **Never use arbitrary sleeps or non-retrying checks** (`setTimeout`, `page.waitForTimeout`, `expect(await locator.isVisible()).toBe(true)`).
- **Never mock internal hooks, child components, or your own query/store/Zod wrappers** when an MSW or storage boundary mock exercises the real integration.
- **Never wrap `render`/`userEvent` in redundant `act()`, run side effects inside `waitFor()`, share mutable `QueryClient`/stores/timers across tests, or hide failures** via `.skip`, loosened assertions, or retry inflation.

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

function renderList() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><InvoiceList /></QueryClientProvider>);
}

describe('InvoiceList', () => {
  afterEach(() => server.resetHandlers());

  it('shows an error alert on failure and recovers on retry', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/invoices', () => HttpResponse.json({ message: 'Unavailable' }, { status: 503 }), { once: true }),
    );
    renderList();

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load invoices/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('heading', { name: /invoices/i })).toBeInTheDocument();
  });
});
```

## Verification and references

- Run targeted specs directly (`vitest run <file>`, `playwright test <spec>`), inspect Playwright traces on retried failures, and follow [Verify behavior](../../../../RULES.md#verify-behavior) for broader suite escalation.
- Docs: [Vitest](https://vitest.dev/guide/), [Testing Library Query Priority](https://testing-library.com/docs/queries/about/#priority), [Playwright Best Practices](https://playwright.dev/docs/best-practices).
