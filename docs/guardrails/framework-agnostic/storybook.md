# Storybook Guardrails

## Scope and ownership

Storybook is an **optional** component-workshop guardrail—apply it only when the target repository already uses Storybook or explicitly adopts a component workshop or design system (never scaffold Storybook unprompted on greenfield apps). It owns Storybook v9/v10+ ESM `.storybook/` configuration and consolidated `storybook/*` imports, typed Component Story Format (CSF3 `satisfies Meta<typeof Component>` and CSF Factories `definePreview` → `preview.meta()` → `meta.story()` when configured), `*.stories.*` colocation and production-bundle isolation, per-story decorator and provider isolation, `args`/`fn()` contracts, scoped `play` interaction checks, `@storybook/addon-vitest` and `@storybook/addon-a11y` integration, and static `storybook build` publishing hygiene.

Non-overlapping rules live in sibling docs and skills: [Testing](../foundations/testing.md) owns test layer selection, accessible query priority, `userEvent`, MSW boundary mocking, async isolation, and anti-flakiness defaults; [UI Craft](../foundations/ui-craft.md) owns visual hierarchy, UI state anatomy, realistic domain copy, and responsive resilience; [Accessibility](../foundations/accessibility.md) owns WCAG 2.2 AA rules, semantic HTML, keyboard/focus lifecycles, and live regions; [Architecture](../foundations/architecture.md) owns feature-first DAG boundaries, colocation conventions, and ESLint Flat Config; [Security](../foundations/security.md) and [Release & Deployment](../foundations/release-and-deployment.md) own secret/PII hygiene and static artifact exposure; [Internationalization (i18n)](../foundations/i18n.md) owns locale/RTL layout variants; [TypeScript](typescript.md) and [JavaScript](javascript.md) own compiler strictness, `satisfies`, `@typescript-eslint/no-deprecated`, and ESM hygiene; [TanStack Query](../react-libraries/tanstack-query.md), [Zustand](../react-libraries/zustand.md), [Redux Toolkit](../react-libraries/redux-toolkit.md), and [RTK Query](../react-libraries/rtk-query.md) own fresh store and `QueryClient` factories; and [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md) plus [React Web Testing](../../../.agents/skills/react-web-testing/SKILL.md) govern visual and browser verification workflows.

## Guardrails

### Do

- **Use Storybook v9/v10+ consolidated imports and ESM configuration:** import utilities from `storybook/*` subpaths (`storybook/test`, `storybook/actions`, `storybook/viewport`, `storybook/theming`), keep `.storybook/main.ts` and `.storybook/preview.tsx` pure ESM, and remove deprecated empty wrapper packages ([Dependency versions](../../../.agents/skills/react-web-engineering/references/dependency-versions.md)).
- **Author colocated, typed CSF3 stories (or CSF Factories when configured):** place `*.stories.tsx` (`.stories.ts` when JSX-free) beside the component; use `const meta = { component: ... } satisfies Meta<typeof Component>` and `type Story = StoryObj<typeof meta>` (or `definePreview` → `preview.meta()` → `meta.story()` when the repo uses CSF Factories), driving stories through public `args` and realistic domain data ([UI Craft](../foundations/ui-craft.md#do)).
- **Cover meaningful component states and spy on callbacks with `fn()`:** author focused stories for relevant UI states and locale/theme variants per [UI Craft](../foundations/ui-craft.md#do) and [Internationalization (i18n)](../foundations/i18n.md), and bind callback props with `fn()` from `storybook/test` so actions log and are assertable.
- **Isolate mutable providers, stores, routers, and network mocks per story:** construct fresh per-story-mount `QueryClient` (`useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))` inside a wrapper component per [TanStack Query](../react-libraries/tanstack-query.md#do)), store factory instances (`makeStore()` / fresh Zustand state), memory routers, and per-story MSW handlers rather than sharing module-level singletons; keep global `.storybook/preview.tsx` decorators lean (CSS entry, theme, and thin app-root providers that construct fresh instances per mount) and scope feature stores, routers, and mocks to meta or story level.
- **Keep `play` interaction checks accessible and component-scoped:** inside `play: async ({ canvas, userEvent, args })`, apply [Testing](../foundations/testing.md#do) query priority, `userEvent`, and declarative waits, asserting public outputs (`expect(args.onSubmit).toHaveBeenCalledWith(...)`) without duplicating multi-route E2E journeys.
- **Run stories as automated browser and accessibility checks:** use `@storybook/addon-vitest` (Vitest Browser Mode) with `@storybook/addon-a11y` configured to `parameters.a11y.test: 'error'` globally, downgrading known legacy exceptions narrowly to `'todo'` at story or meta level only while remediating.
- **Isolate stories, mocks, and static builds from production:** exclude `*.stories.*` and `.storybook/*` from production builds and runtime application imports ([Architecture](../foundations/architecture.md)), and keep published `storybook build` static artifacts free of secrets, private endpoints, or real customer PII ([Security](../foundations/security.md)).

### Don't

- **Never scaffold Storybook unprompted** in a repository that does not use or request a component workshop.
- **Never use legacy or removed Storybook APIs and packages:** forbid `storiesOf`, CSF2 `Template.bind({})`, CommonJS `.storybook/main.js`, `@storybook/test-runner`, `@storybook/test`, `@storybook/jest`, `@storybook/testing-library`, `@storybook/addon-essentials`, `@storybook/addon-interactions`, `@storybook/blocks`, and `@storybook/global`.
- **Never share mutable `QueryClient`, store singletons, MSW overrides, or live network calls across stories**, or stack feature providers globally in `.storybook/preview.tsx` ("Decorator Hell").
- **Never use placeholder copy (`Lorem ipsum`), dead no-op callbacks (`onClick={() => {}}`), or happy-path-only stories** for components with async, empty, error, or overflow states.
- **Never use `fireEvent`, `setTimeout`, or brittle DOM/CSS selectors in `play` functions**, or mirror full multi-route E2E journeys in stories.
- **Never leave `parameters.a11y.test: 'off'` or global `'todo'`** silently masking accessibility regressions.
- **Never import `*.stories.*` or `.storybook/*` from production code**, or publish static Storybook builds containing secrets, credentials, or customer PII.

## Minimal patterns

### Typed CSF3 stories with `fn()` and accessible `play` check

```tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { InvoiceActionBar } from './InvoiceActionBar';

const meta = {
  component: InvoiceActionBar,
  args: {
    invoiceNumber: 'INV-2026-0412',
    status: 'ready',
    onApprove: fn(),
    onRetry: fn(),
  },
} satisfies Meta<typeof InvoiceActionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: /approve invoice/i }));
    await expect(args.onApprove).toHaveBeenCalledWith('INV-2026-0412');
  },
};

export const Submitting: Story = {
  args: {
    status: 'submitting',
  },
};

export const ErrorState: Story = {
  args: {
    status: 'error',
    errorMessage: 'Unable to submit approval. Try again.',
  },
};
```

### Isolated per-story provider decorator and global a11y gate (`.storybook/preview.tsx`)

```tsx
import { useState, type ReactNode } from 'react';
import type { Preview } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../src/index.css';

function StoryQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

// When using CSF Factories, wrap this configuration with `definePreview(...)` from `@storybook/react-vite`.
const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
    },
  },
  // Attach StoryQueryProvider at meta or story level instead when only a subset of stories use TanStack Query.
  decorators: [
    (Story) => (
      <StoryQueryProvider>
        <Story />
      </StoryQueryProvider>
    ),
  ],
};

export default preview;
```

## Verification and references

- Run `vitest --project=storybook` (via `@storybook/addon-vitest`, or the repository's configured Storybook test script), `storybook build` to catch broken story indexing or imports, `tsc --noEmit`, and ESLint (`eslint-plugin-storybook` when installed).
- Skill and sibling references: [React UI Review](../../../.agents/skills/react-web-ui-review/SKILL.md), [React Web Testing](../../../.agents/skills/react-web-testing/SKILL.md), [Testing](../foundations/testing.md), [UI Craft](../foundations/ui-craft.md), [Accessibility](../foundations/accessibility.md), [Architecture](../foundations/architecture.md), [Security](../foundations/security.md), [Release & Deployment](../foundations/release-and-deployment.md), [Internationalization (i18n)](../foundations/i18n.md), [TypeScript](typescript.md), [JavaScript](javascript.md), [Dependency versions](../../../.agents/skills/react-web-engineering/references/dependency-versions.md).
- Maintainer docs: [Storybook Documentation](https://storybook.js.org/docs), [Writing Stories (CSF3)](https://storybook.js.org/docs/writing-stories), [Storybook Vitest Addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon), [Storybook Accessibility Testing](https://storybook.js.org/docs/writing-tests/accessibility-testing), [Storybook Migration Guide](https://storybook.js.org/docs/migration-guide).
