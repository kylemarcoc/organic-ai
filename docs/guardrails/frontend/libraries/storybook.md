---
trigger: model_decision
description: "Optional Storybook v9/v10+ guardrails: ESM .storybook config, typed CSF3/CSF Factories, per-story provider isolation, fn()/play checks, and addon-vitest/a11y."
---

# Storybook Guardrails

## Scope and ownership

Storybook is an **optional** component-workshop guardrail—apply only when the repository already uses Storybook or explicitly adopts a workshop/design system (never scaffold unprompted). It owns Storybook v9/v10+ ESM `.storybook/` config, `storybook/*` imports, typed CSF3 / CSF Factories, `*.stories.*` bundle isolation, per-story providers/MSW mocks, `args`/`fn()`/`play` checks, and `@storybook/addon-vitest` + `@storybook/addon-a11y`.

Adjacent: [Testing](../engineering/testing.md), [UI Craft](../design/ui-craft.md), [Accessibility](../design/accessibility.md), [Architecture](../engineering/architecture.md), [Security](../engineering/security.md), [TanStack Query](tanstack-query.md).

## Guardrails

### Do

- **Use Storybook v9/v10+ ESM config and `storybook/*` imports:** import from `storybook/test`, `storybook/actions`, `storybook/viewport`, `storybook/theming`; keep `.storybook/main.*` and `.storybook/preview.*` ESM; remove empty wrapper packages.
- **Colocate typed CSF3 (or CSF Factories) stories with `args` and `fn()`:** place `*.stories.tsx` (`.stories.ts` if JSX-free) beside components; use `satisfies Meta<typeof Component>` + `StoryObj<typeof meta>` (or `definePreview` → `preview.meta()` → `meta.story()`); cover UI states and locale/theme variants with realistic domain data ([UI Craft](../design/ui-craft.md#do), [Internationalization (i18n)](../design/i18n.md)) and bind callbacks via `fn()`.
- **Isolate mutable providers, stores, routers, and MSW mocks per story:** create fresh per-mount `QueryClient` (`useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))` per [TanStack Query](tanstack-query.md#do)), store factories (`makeStore()`), memory routers, and MSW handlers; keep global `.storybook/preview.*` decorators minimal (CSS, theme, thin root providers).
- **Keep `play` checks accessible and component-scoped:** apply [Testing](../engineering/testing.md#do) query priority, `userEvent`, and declarative waits inside `play: async ({ canvas, userEvent, args })`, asserting public `args` callbacks without duplicating multi-route E2E flows.
- **Run automated story and a11y checks:** prefer `@storybook/addon-vitest` over `@storybook/test-runner` on Vite repos, and configure `@storybook/addon-a11y` to `parameters.a11y.test: 'error'` globally (downgrading narrowly to `'todo'` only while remediating legacy stories).
- **Isolate stories and static builds from production and secrets:** exclude `*.stories.*` and `.storybook/*` from production bundles/imports ([Architecture](../engineering/architecture.md)), and keep `storybook build` artifacts free of secrets, private endpoints, and customer PII ([Security](../engineering/security.md)).

### Don't

- **Never scaffold Storybook unprompted** in a repo without an existing or requested component workshop.
- **Never use removed/legacy Storybook APIs or CommonJS config:** forbid `storiesOf`, CSF2 `Template.bind({})`, CommonJS `.storybook/main.js` (ESM `.js` is fine in JS-only repos), `@storybook/test`, `@storybook/jest`, `@storybook/testing-library`, `@storybook/addon-essentials`, `@storybook/addon-interactions`, `@storybook/blocks`, and `@storybook/global` (and avoid `@storybook/test-runner` on Vite repos).
- **Never share mutable `QueryClient`, store singletons, MSW overrides, or live network calls across stories**, or stack feature providers globally in `.storybook/preview.*` ("Decorator Hell").
- **Never leave `parameters.a11y.test: 'off'` or global `'todo'`** masking accessibility regressions.

## Minimal patterns

### Typed CSF3 stories with `fn()` and `play` check

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { InvoiceActionBar } from './InvoiceActionBar';

const meta = {
  component: InvoiceActionBar,
  args: { invoiceNumber: 'INV-2026-0412', status: 'ready', onApprove: fn(), onRetry: fn() },
} satisfies Meta<typeof InvoiceActionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /approve invoice/i }));
    await expect(args.onApprove).toHaveBeenCalledWith('INV-2026-0412');
  },
};

export const ErrorState: Story = {
  args: { status: 'error', errorMessage: 'Unable to submit approval. Try again.' },
};
```

### Per-story provider isolation + global a11y gate (`.storybook/preview.tsx`)

```tsx
import { useState, type ReactNode } from 'react';
import type { Preview } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../src/index.css';

function StoryQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

const preview: Preview = {
  parameters: { a11y: { test: 'error' } },
  decorators: [(Story) => <StoryQueryProvider><Story /></StoryQueryProvider>],
};

export default preview;
```

## Verification and references

- Run `vitest --project=storybook` (or the configured Storybook test script), `storybook build`, `tsc --noEmit`, and ESLint (`eslint-plugin-storybook`).
- Docs: [Storybook Documentation](https://storybook.js.org/docs), [Storybook Vitest Addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon), [Storybook Accessibility Testing](https://storybook.js.org/docs/writing-tests/accessibility-testing).
